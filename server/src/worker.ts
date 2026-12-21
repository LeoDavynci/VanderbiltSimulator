import { productionOrigin } from "../../shared/production";
import {admin, Registry, hub, internal, identity, rpc} from "./admin";
import {moderation,uuid,type Command} from "../../shared/admin";
import {campusTime} from "../../src/net/campusTime";
import {places} from "./places";
function validSample(k:string){
 return /^(?:FPS:[0-9]{1,3}|Browser · (Safari|Chrome|Firefox|Other)|Device · (Mobile|Desktop)|Ability · (Web swing|Meteor|Snowballs)|Transport · (Walk|Bike|Scooter|Car)|Exit · (Outdoors|Indoors))$/.test(k) ||
 (/^(Visit|Discovery) · /.test(k)&&places.has(k.split(" · ")[1])&&k.split(" · ").length===2);
}
import { isMountedHit, isSlapHit } from "../../src/player/mountedStrike";
// Multiplayer relay: one Durable Object per room. It tells players who is here and passes poses between them.
// Poses are relayed as they arrive (about 5 a second per player), so a room with nobody in it does no work.
import { hasRoom } from "../../src/net/seat";
import { isAdmin, logChat } from "./chatLog";
import { censor, strike, type Record as Offences } from "./moderation";
import { aboard, aboardAny, board, HELI_COUNT, HELI_RESPAWN_SEC, leave as heliLeave, padHeli, respawn, type HeliState } from "../../src/net/heli";
import { BITE_HIT, cleanLook, cleanName, MAX_PLAYERS, parseDisguiseOut, parseHi, parseHitOut, parseHeliBoard, parseHeliLeave, parseSayOut, parseSkyOut, parseSeatOut, parseSnowThrow, SNOW_RELAY_MIN_MS, relayPose, decodePose, legacyRelayedPose, type Disguise, type Fsae, type FsaeRest, type Heli, type Say, type Sky, type Seat, type Join, type Leave, type Hello, type Hit, type Status, type SnowThrown, type SayOut, type Unsent } from "../../src/net/protocol";

export interface Env { ADMIN_ORIGIN?:string; SUPABASE_SERVICE_ROLE_KEY?:string; ROOM: DurableObjectNamespace }
const CORS = { "access-control-allow-origin": "*" }; // the game page is on another origin
interface Player { production: boolean; guest:string; account?:string; muted:number; pending:Promise<void>; rate:number; packets:number; id: number; name: string; look: object | null; disguise: Disguise; hi: boolean; social: boolean; mobile: boolean; ride: 0 | 1 | 2 | 3; squirrel: boolean; seat: number; sayAt: number; snowAt: number; offences: Offences } // ride: what they are riding, from their poses. seat: id of the driver they sit with, or 0

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if(url.pathname.startsWith("/admin/"))return admin(req,env);
    const room = (url.searchParams.get("room") ?? "").replace(/[^\w-]/g, "").slice(0, 32);
    if (url.pathname === "/status") { // the title screen asks how full a room is before anyone joins
      if (!room) return new Response("missing room", { status: 400, headers: CORS });
      const headers = { ...CORS, "content-type": "application/json", "cache-control": "no-store" };
      try {
        const r = await env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
        return new Response(r.body, { status: r.status, headers });
      } catch (error) {
        // Only an explicit daily quota error permits offline play. Overload and other failures are retried.
        const quota = error instanceof Error && /\b(?:daily\b.*\b(?:quota|limit)|(?:quota|limit)\b.*\bdaily)\b/i.test(error.message);
        if (!quota) console.error(error);
        return Response.json({ error: quota ? "quota" : "unavailable" }, { status: quota ? 429 : 503, headers });
      }
    }
    if (url.pathname !== "/ws") return new Response("Vanderbilt Simulator multiplayer relay", { status: 200 });
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    if (!room) return new Response("missing room", { status: 400 });
    return env.ROOM.get(env.ROOM.idFromName(room)).fetch(req);
  },
};

export class Room implements DurableObject {
  constructor(_state:DurableObjectState, private env:Env){}
  private registry=new Registry();
  private room="";
  private pulse?:ReturnType<typeof setInterval>;
  private disabled=new Set<string>();
  private timers=new Map<string,ReturnType<typeof setTimeout>>();
  private presence(){
    if(!this.env?.SUPABASE_SERVICE_ROLE_KEY)return;
    const ids=[...this.players.values()].filter(p=>p.production).map(p=>p.account||p.guest);
    if (!ids.length && !this.pulse) return;
    void internal(this.env,hub,{room:this.room,ids}).catch(()=>{});
    if(!ids.length){
      clearInterval(this.pulse);
      this.pulse=undefined;
      this.disabled.clear();
      for(const timer of this.timers.values())clearTimeout(timer);
      this.timers.clear();
      this.sky={t:"sky",weather:null,offset:0};
    }else if(!this.pulse)this.pulse=setInterval(()=>this.presence(),15000);
  }
  private apply(c:Command){
    if(!this.players.size)return false;
    const {action,target,value,minutes}=c;
    if(moderation.some(a=>a===action)){
      let found=false;
      for(const [ws,p] of this.players){
        if((p.account||p.guest)!==target)continue;
        found=true;
        if(action==="Ban"||action==="Kick"){ws.close(4003,action);this.drop(ws,p)}
        if(action==="Mute"||action==="Unmute")p.muted=action==="Mute"?Date.now()+minutes*60000:0;
      }
      return found;
    }
    if(target!==this.room)return false;
    if(action==="Announcement"){this.tell({t:"notice",text:value});return true}
    const set=(reset:boolean)=>{
      if(action==="Weather"){
        this.sky.weather=reset||value==="auto"?null:value as Sky["weather"];
        this.tell(this.sky);
      }else if(action==="Time"){
        this.sky.offset=reset?0:(Number(value)-campusTime(Date.now(),"America/Chicago").hour+24)%24;
        this.tell(this.sky);
      }else{
        if(reset||value==="Enabled")this.disabled.delete(action);else this.disabled.add(action);
        this.tell({t:"rules",disabled:[...this.disabled]});
      }
    };
    clearTimeout(this.timers.get(action));
    set(false);
    this.timers.set(action,setTimeout(()=>{set(true);this.timers.delete(action)},minutes*60000));
    return true;
  }
  private async record(ws:WebSocket,p:Player,data:string){
    const msg=JSON.parse(data);
    if(msg.t==="identity"){
      if(p.account)p.guest="guest:"+this.room+":"+crypto.randomUUID();
      p.account=undefined;
      if(msg.token){
        const user=typeof msg.token==="string"&&await identity(msg.token);
        if(!user|| (await rpc<{banned:boolean}>(this.env,"limits",{who:user.id})).banned){
          ws.close(4003,"Account unavailable");this.drop(ws,p);return;
        }
        p.account=user.id;
      }
      if (p.production) this.presence();
      return;
    }
    if (!p.production) return;
    if(msg.t==="metrics"){
      const samples=msg.samples;
      if(samples&&Object.keys(samples).length<=64&&Object.entries(samples).every(([k,v])=>validSample(k)&&typeof v==="number"&&Number.isInteger(v)&&v>0&&v<=100))
        await rpc(this.env,"metrics",{samples});
      return;
    }
    const {sid,seq,spans,finished}=msg;
    if(!uuid.test(sid)||!Number.isSafeInteger(seq)||seq<0||!Array.isArray(spans)||spans.length>64||
       !spans.every(a=>Array.isArray(a)&&a.length===3&&a.slice(0,2).every(v=>Number.isSafeInteger(v)&&v>=0&&v<2147483647)&&["active","idle","paused"].includes(a[2])))return;
    // A signed-in heartbeat can never contribute a guest key.
    const browser = !p.account && typeof msg.browser === "string" && uuid.test(msg.browser) ? msg.browser : null;
    await rpc(this.env,"beat",{sid,seq_no:seq,who:p.account||null,place:this.room==="lobby"?"lobby":"indoors",spans,finished:finished===true,browser});

  }

  private players = new Map<WebSocket, Player>();
  private ids = new Set<number>();
  private helis: HeliState[] = Array.from({ length: HELI_COUNT }, padHeli);
  private fsaeAt: FsaeRest | null = null; // the one FSAE car: where it is, or was left
  private sky: Sky = { t: "sky", offset: 0, weather: null }; // what an admin set: a held weather stays until they change it or everyone leaves, the time offset until that admin leaves
  private skyBy = 0; // id of the admin who last moved the clock, or 0
  private fsaeDriver = 0; // id of who is in it, or 0
  private wreckTimers: (ReturnType<typeof setTimeout> | null)[] = Array.from({ length: HELI_COUNT }, () => null);

  async fetch(req: Request): Promise<Response> {
    const url=new URL(req.url);
    if(url.pathname==="/internal"){
      if(req.method==="POST"){
        const data=await req.clone().json<{command?:Command}>();
        if(data.command)return new Response(null,{status:this.apply(data.command)?204:409});
      }
      return this.registry.handle(req,this.env);
    }
    if (url.pathname === "/status") return Response.json({ online: this.players.size, productionOnline: [...this.players.values()].filter(p=>p.production).length, max: MAX_PLAYERS } satisfies Status);
    if (this.players.size >= MAX_PLAYERS) return new Response("room full", { status: 503 });
    const [client, server] = Object.values(new WebSocketPair()) as [WebSocket, WebSocket];
    server.accept();
    server.binaryType = "arraybuffer"; // newer compatibility dates default to Blob
    this.room=(url.searchParams.get("room")||"").replace(/[^\w-]/g,"").slice(0,32);
    const production = url.searchParams.get("build") === "production" && productionOrigin(req.headers.get("Origin"));
    const player: Player = { production, guest:"guest:"+this.room+":"+crypto.randomUUID(), muted:0, pending:Promise.resolve(),rate:0,packets:0,id: this.freeId(), name: "Student", look: null, disguise: null, hi: false, social: false, mobile: false, ride: 0, squirrel: false, seat: 0, sayAt: 0, snowAt: 0, offences: { strikes: [], mutedUntil: 0 } };
    this.players.set(server, player);
    this.ids.add(player.id);
    if (production) this.presence();
    server.send(JSON.stringify({ t: "hello", id: player.id, social: true } satisfies Hello));
    for (const other of this.players.values()) if (other.hi) server.send(JSON.stringify({ t: "join", id: other.id, name: other.name, look: other.look, ...(other.disguise ? { disguise: other.disguise } : {}), ...(other.mobile ? { mobile: true as const } : {}) } satisfies Join));
    this.helis.forEach((state, h) => server.send(JSON.stringify({ t: "heli", h, state, take: 0 } satisfies Heli)));
    server.send(JSON.stringify({ t: "fsae", at: this.fsaeAt } satisfies Fsae));
    server.send(JSON.stringify(this.sky));
    if(this.disabled.size)server.send(JSON.stringify({t:"rules",disabled:[...this.disabled]}));
    for (const other of this.players.values()) if (other.hi && other.seat) server.send(JSON.stringify({ t: "seat", id: other.id, on: other.seat } satisfies Seat));
    server.addEventListener("message", (e) => this.onMessage(server, player, e.data));
    const drop = (): void => this.drop(server, player);
    server.addEventListener("close", drop);
    server.addEventListener("error", drop);
    return new Response(null, { status: 101, webSocket: client });
  }

  private freeId(): number {
    for (let id = 1; id < 255; id++) if (!this.ids.has(id)) return id;
    return 255;
  }

  private onMessage(from: WebSocket, me: Player, data: string | ArrayBuffer): void {
    if(!this.players.has(from))return;
    if (typeof data === "string") {
      if(this.env?.SUPABASE_SERVICE_ROLE_KEY && (data.startsWith('{"t":"identity"')||data.startsWith('{"t":"metrics"')||data.startsWith('{"t":"beat"'))){
        if(Date.now()-me.rate>15000){me.rate=Date.now();me.packets=0}
        if(data.length>16384||++me.packets>10)return;
        me.pending=me.pending.then(()=>this.record(from,me,data)).catch(()=>{
          if(data.startsWith('{"t":"identity"')){from.close(4003,"Authentication unavailable");this.drop(from,me)}
        });
        return;
      }
      const hit = parseHitOut(data);
      if (hit) { // a punch lands on one player: only they hear about it
        const mounted = isMountedHit(hit.move);
        if (!me.hi || hit.to === me.id || (mounted && me.ride !== 1 && me.ride !== 2) || (hit.move === BITE_HIT && !me.squirrel)) return;
        for (const [s, p] of this.players) {
          if (p.id !== hit.to || !p.hi) continue;
          const move = mounted && !p.social ? (isSlapHit(hit.move) ? 2 : 0) : hit.move;
          try { s.send(JSON.stringify({ t: "hit", from: me.id, yaw: hit.yaw, move } satisfies Hit)); } catch { /* closing */ }
          break;
        }
        return;
      }
      const snow = parseSnowThrow(data);
      if (snow) {
        if(this.disabled.has("Snowballs"))return;
        const now = Date.now();
        if (me.hi && !me.ride && !me.seat && aboardAny(this.helis, me.id) < 0 && now - me.snowAt >= SNOW_RELAY_MIN_MS) {
          me.snowAt = now;
          this.broadcast(JSON.stringify({ ...snow, id: me.id } satisfies SnowThrown), from);
        }
        return;
      }
      const say = parseSayOut(data);
      if (say) { // at most one line every 400 ms per player
        const now = Date.now();
        if (me.hi && now - me.sayAt >= 400) { me.sayAt = now; void this.chat(from, me, say); }
        return;
      }
      const sky = parseSkyOut(data);
      if (sky) { if (!this.env?.SUPABASE_SERVICE_ROLE_KEY && me.hi) void isAdmin(sky.token).then((ok) => { if (ok) { this.skyBy = me.id; this.tell(this.sky = { t: "sky", offset: sky.offset, weather: sky.weather }); } }); return; }
      const dis = parseDisguiseOut(data);
      if (dis) {
        if (!me.hi) return;
        const apply = (d: Disguise): void => {
          me.disguise = d;
          this.broadcast(JSON.stringify({ t: "join", id: me.id, name: me.name, look: me.look, ...(d ? { disguise: d } : {}), ...(me.mobile ? { mobile: true as const } : {}) } satisfies Join), from);
        };
        if (dis.disguise === null) apply(null);
        else void isAdmin(dis.token).then((ok) => { if (ok) apply(dis.disguise); });
        return;
      }
      const into = parseHeliBoard(data);
      if (into) { const next = me.hi && aboardAny(this.helis, me.id) < 0 ? board(this.helis[into.h]!, me.id) : null; if (next) this.setHeli(into.h, next, 0); return; }
      const out = parseHeliLeave(data);
      if (out) { this.heliOut(out.h, me, out.grounded, out.at); return; }
      const seat = parseSeatOut(data);
      if (seat) { this.seat(me, seat); return; }
      const hi = parseHi(data);
      if (!hi) return;
      me.name = censor(hi.name).flagged ? "Student" : hi.name;
      me.look = cleanLook(hi.look);
      me.hi = true;
      me.social = hi.social === true;
      me.mobile = hi.mobile === true;
      this.broadcast(JSON.stringify({ t: "join", id: me.id, name: me.name, look: me.look, ...(me.disguise ? { disguise: me.disguise } : {}), ...(me.mobile ? { mobile: true as const } : {}) } satisfies Join), from); // a changed look is a join again
      return;
    }
    if (!me.hi) return; // poses count only from players who have introduced themselves
    const flags = new Uint8Array(data)[19]!, ride = (flags >> 4) & 3;
    if (data.byteLength >= 20) me.squirrel = !!(flags & 8); // only a squirrel may bite
    if (data.byteLength >= 20 && ride !== me.ride) { me.ride = ride as Player["ride"]; if (!ride) this.clearSeats(me.id); } // a driver who gets off takes the seats with them
    const out = relayPose(data, me.id);
    if (out) this.broadcast(out, from, legacyRelayedPose(out));
    if (out && (ride === 3 || this.fsaeDriver === me.id)) this.trackFsae(me, decodePose(data));
  }

  /** Show a line to the room: signed in players are recorded under their account name, guests use their own name. */
  private async chat(from: WebSocket, me: Player, say: SayOut): Promise<void> {
    if (this.env?.SUPABASE_SERVICE_ROLE_KEY) {
      await me.pending;
      if (!this.players.has(from)) return;
      if (me.account || say.token) {
        const user = say.token && await identity(say.token).catch(() => null);
        const limits = user && await rpc<{ muted:boolean; banned:boolean }>(this.env, "limits", {who:user.id}).catch(() => null);
        if (!user || !limits || limits.banned || limits.muted || me.account !== user.id) {
          from.send(JSON.stringify({t:"unsent"} satisfies Unsent));
          return;
        }
      }
    }
    const now = Date.now();
    if (now < me.muted || now < me.offences.mutedUntil) { try { from.send(JSON.stringify({ t: "unsent" } satisfies Unsent)); } catch { /* closing */ } return; }
    const { text, flagged } = censor(say.text);
    if (flagged) strike(me.offences, now); // masked, and repeat offenders are muted
    const name = say.token ? await logChat(say.token, text) : me.name; // guest chat is unrecorded
    if (name !== null) { this.broadcast(JSON.stringify({ t: "say", id: me.id, name: censor(cleanName(name)).text, text } satisfies Say), from); return; }
    try { from.send(JSON.stringify({ t: "unsent" } satisfies Unsent)); } catch { /* closing */ }
  }

  /** Follow the FSAE car from its driver's poses, and tell the room where it was left when they get out. */
  private trackFsae(me: Player, pose: ReturnType<typeof decodePose>): void {
    if (pose?.fsae && (!this.fsaeDriver || this.fsaeDriver === me.id)) {
      this.fsaeDriver = me.id;
      this.fsaeAt = { x: pose.x, z: pose.z, yaw: pose.yaw };
    } else if (this.fsaeDriver === me.id) this.parkFsae();
  }

  private parkFsae(): void {
    this.fsaeDriver = 0;
    this.tell({ t: "fsae", at: this.fsaeAt });
  }

  /** Board someone's ride if it has room, or get off. Everyone, the passenger included, hears the result. */
  private seat(me: Player, m: NonNullable<ReturnType<typeof parseSeatOut>>): void {
    if (!me.hi) return;
    if (m.t === "unboard") { if (me.seat) { me.seat = 0; this.tell({ t: "seat", id: me.id, on: 0 }); } return; }
    const driver = [...this.players.values()].find((p) => p.id === m.to && p.hi);
    if (!driver || driver === me || me.seat || me.ride || !driver.ride || driver.seat || driver.id === this.fsaeDriver) return; // the FSAE car has one seat
    const seated = [...this.players.values()].filter((p) => p.seat === driver.id).length;
    if (!hasRoom(driver.ride, seated)) return;
    me.seat = driver.id;
    this.tell({ t: "seat", id: me.id, on: driver.id });
  }

  /** Everyone sitting with driver `id` is out of their seat. */
  private clearSeats(id: number): void {
    for (const p of this.players.values()) if (p.seat === id) { p.seat = 0; this.tell({ t: "seat", id: p.id, on: 0 }); }
  }

  /** Someone leaves the helicopter: a pilot hands it to the first rider, or the last one out parks or crashes it. */
  private heliOut(h: number, me: Player, grounded: boolean, at: Parameters<typeof heliLeave>[3]): void {
    if (!aboard(this.helis[h]!, me.id)) return;
    const r = heliLeave(this.helis[h]!, me.id, grounded, at);
    this.setHeli(h, r.state, r.takeover);
  }

  private setHeli(h: number, state: HeliState, take: number): void {
    this.helis[h] = state;
    this.tell({ t: "heli", h, state, take });
    const timer = this.wreckTimers[h];
    if (timer) clearTimeout(timer);
    this.wreckTimers[h] = state.phase === "wreck" ? setTimeout(() => { this.wreckTimers[h] = null; this.setHeli(h, respawn(this.helis[h]!), 0); }, HELI_RESPAWN_SEC * 1000) : null;
  }

  private tell(msg: Seat | Heli | Fsae | Sky | {t:"notice",text:string} | {t:"rules",disabled:string[]}): void {
    const text = JSON.stringify(msg);
    for (const s of this.players.keys()) { try { s.send(text); } catch { /* closing */ } }
  }

  private broadcast(msg: string | ArrayBuffer, except: WebSocket, legacy = msg): void {
    for (const [s, p] of this.players) if (s !== except) { try { s.send(p.social ? msg : legacy); } catch { /* closing */ } }
  }

  private drop(ws: WebSocket, p: Player): void {
    if (!this.players.delete(ws)) return;
    this.ids.delete(p.id);
    if (p.production) this.presence();
    this.clearSeats(p.id);
    const h = aboardAny(this.helis, p.id);
    if (h >= 0) this.heliOut(h, p, false, null); // dropped off the network: no pose, so it carries on from where it was last known
    if (p.hi) this.broadcast(JSON.stringify({ t: "leave", id: p.id } satisfies Leave), ws);
    if (this.skyBy === p.id) { this.skyBy = 0; if (this.sky.offset) this.tell(this.sky = { ...this.sky, offset: 0 }); } // the admin's time goes with them: the room is back on real time
    if (this.fsaeDriver === p.id) this.parkFsae(); // dropped off the network: it stays where it was last seen
  }
}

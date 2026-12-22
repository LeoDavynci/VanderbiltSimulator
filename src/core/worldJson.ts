const files = new Map<string, Promise<unknown>>();

/** A file from /world, downloaded and parsed once however many systems want it. Callers share the result, so treat it as read only. Rejects when the file is missing. */
export function worldJson<T>(name: string): Promise<T> {
  let file = files.get(name);
  if (!file) {
    file = fetch(`/world/${name}`).then((res) => {
      if (!res.ok) throw new Error(`${name}: ${res.status}`);
      return res.json() as Promise<unknown>;
    });
    files.set(name, file);
  }
  return file as Promise<T>;
}

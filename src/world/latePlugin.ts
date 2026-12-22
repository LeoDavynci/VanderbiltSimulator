import { MaterialPluginBase } from "@babylonjs/core";

/** What a plugin adds to its material's shader: values it sets and their plain declarations. */
export interface PluginUniforms { ubo: { name: string; size: number; type: string }[]; fragment?: string; vertex?: string }
export type PluginCode = { [point: string]: string } | null;

/** A shader plugin that may join a material that is already being drawn (lamps finish loading late, snow comes with the weather).
 * Babylon creates a shader first and compiles it a moment later, with the code of whatever plugins the material has by then. A plugin
 * that joined in between would add code that uses values the shader never declared. So its code stays empty until Babylon has asked
 * for its values, which it does when it rebuilds the material for the new plugin. The places the code goes are always given:
 * Babylon reads them again each time another plugin joins. */
export abstract class LatePlugin extends MaterialPluginBase {
  private declared = false;
  protected abstract uniforms(): PluginUniforms;
  protected abstract code(shaderType: string): PluginCode;
  override getUniforms(): PluginUniforms { this.declared = true; return this.uniforms(); }
  override getCustomCode(shaderType: string): PluginCode {
    const code = this.code(shaderType);
    return this.declared || !code ? code : Object.fromEntries(Object.keys(code).map((point) => [point, ""]));
  }
}

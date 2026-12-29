// Links WebGL2 shader programs with ANGLE over Direct3D 11, as browsers do on Windows,
// and prints how long each took. Adapted from flyaroundbkk's tools/windows-shaders/compile.c (MIT).
//   compile.exe DIR NAME...   reads DIR/NAME.v and DIR/NAME.f
#include <stdio.h>
#include <stdlib.h>
#include <windows.h>

#define API __stdcall
typedef void *Ptr;
typedef int Int;
typedef unsigned Uint;
#define FROM(lib, ret, name, args)      \
  typedef ret(API *T_##name) args;      \
  T_##name name = (T_##name)GetProcAddress(lib, #name);

static char *read_source(const char *dir, const char *name, const char *ext, char *out_path, size_t out_size) {
  int len = snprintf(out_path, out_size, "%s/%s.%s", dir, name, ext);
  if (len < 0 || (size_t)len >= out_size) return 0;
  FILE *f = fopen(out_path, "rb");
  if (!f) return 0;
  if (fseek(f, 0, SEEK_END) != 0) { fclose(f); return 0; }
  long n = ftell(f);
  if (n < 0) { fclose(f); return 0; }
  rewind(f);
  char *s = (char *)malloc((size_t)n + 1);
  if (!s) { fclose(f); return 0; }
  size_t got = fread(s, 1, (size_t)n, f);
  int err = ferror(f);
  fclose(f);
  if (err || got != (size_t)n) { free(s); return 0; }
  s[n] = 0;
  return s;
}

static void flatten_log(char *log) {
  for (char *c = log; *c; c++) {
    if (*c == '\n' || *c == '\r') *c = ' ';
  }
}

int main(int argc, char **argv) {
  setvbuf(stdout, 0, _IONBF, 0);
  if (argc < 2) return printf("usage: compile.exe DIR NAME...\n"), 1;

  HMODULE gl = LoadLibraryA("libGLESv2.dll"), egl = LoadLibraryA("libEGL.dll");
  if (!gl || !egl) return printf("cannot load ANGLE: %lu\n", GetLastError()), 1;

  FROM(egl, Ptr, eglGetProcAddress, (const char *))
  FROM(egl, Int, eglInitialize, (Ptr, Int *, Int *))
  FROM(egl, Int, eglChooseConfig, (Ptr, const Int *, Ptr *, Int, Int *))
  FROM(egl, Ptr, eglCreateContext, (Ptr, Ptr, Ptr, const Int *))
  FROM(egl, Ptr, eglCreatePbufferSurface, (Ptr, Ptr, const Int *))
  FROM(egl, Int, eglMakeCurrent, (Ptr, Ptr, Ptr, Ptr))
  FROM(egl, Int, eglGetError, (void))
  if (!eglGetProcAddress || !eglInitialize || !eglChooseConfig || !eglCreateContext || !eglCreatePbufferSurface || !eglMakeCurrent || !eglGetError) {
    return printf("missing EGL exports\n"), 1;
  }

  typedef Ptr(API *GetDisplay)(Uint, Ptr, const Int *);
  GetDisplay display = (GetDisplay)eglGetProcAddress("eglGetPlatformDisplayEXT");
  if (!display) return printf("missing eglGetPlatformDisplayEXT\n"), 1;

  // EGL_PLATFORM_ANGLE_TYPE_ANGLE = Direct3D 11
  Int which[] = {0x3203, 0x3208, 0x3038}, major = 0, minor = 0, count = 0;
  Ptr d = display(0x3202, 0, which), config = 0;
  if (!d || !eglInitialize(d, &major, &minor)) return printf("no Direct3D 11: %x\n", eglGetError()), 1;

  Int want[] = {0x3033, 1, 0x3040, 0x40, 0x3024, 8, 0x3023, 8, 0x3022, 8, 0x3021, 8, 0x3038};
  Int es3[] = {0x3098, 3, 0x3038};
  Int size[] = {0x3057, 16, 0x3056, 16, 0x3038};
  if (!eglChooseConfig(d, want, &config, 1, &count) || count < 1 || !config) {
    return printf("no EGL config: %x\n", eglGetError()), 1;
  }
  Ptr context = eglCreateContext(d, config, 0, es3);
  Ptr surface = eglCreatePbufferSurface(d, config, size);
  if (!context || !surface || !eglMakeCurrent(d, surface, surface, context)) {
    return printf("no context: %x\n", eglGetError()), 1;
  }

  FROM(gl, Uint, glCreateShader, (Uint))
  FROM(gl, void, glDeleteShader, (Uint))
  FROM(gl, void, glShaderSource, (Uint, Int, const char **, Ptr))
  FROM(gl, void, glCompileShader, (Uint))
  FROM(gl, Uint, glCreateProgram, (void))
  FROM(gl, void, glDeleteProgram, (Uint))
  FROM(gl, void, glAttachShader, (Uint, Uint))
  FROM(gl, void, glLinkProgram, (Uint))
  FROM(gl, void, glGetProgramiv, (Uint, Uint, Int *))
  FROM(gl, void, glGetShaderiv, (Uint, Uint, Int *))
  FROM(gl, void, glGetProgramInfoLog, (Uint, Int, Int *, char *))
  FROM(gl, void, glGetShaderInfoLog, (Uint, Int, Int *, char *))
  if (!glCreateShader || !glDeleteShader || !glShaderSource || !glCompileShader || !glCreateProgram || !glDeleteProgram || !glAttachShader || !glLinkProgram || !glGetProgramiv || !glGetShaderiv || !glGetProgramInfoLog || !glGetShaderInfoLog) {
    return printf("missing GL exports\n"), 1;
  }

  for (int i = 2; i < argc; i++) {
    char log[4096] = "";
    char path[600] = "";
    Int ok = 1;
    Uint program = glCreateProgram();
    if (!program) {
      printf("0 %s FAILED glCreateProgram returned 0\n", argv[i]);
      continue;
    }
    for (int k = 0; k < 2 && ok; k++) {
      char *source = read_source(argv[1], argv[i], k ? "f" : "v", path, sizeof path);
      if (!source) {
        ok = 0;
        snprintf(log, sizeof log, "missing or unreadable file: %s", path);
        break;
      }
      Uint shader = glCreateShader(k ? 0x8B30 : 0x8B31);
      if (!shader) {
        free(source);
        ok = 0;
        snprintf(log, sizeof log, "glCreateShader returned 0");
        break;
      }
      const char *ptr = source;
      glShaderSource(shader, 1, &ptr, 0);
      glCompileShader(shader);
      glGetShaderiv(shader, 0x8B81, &ok);
      if (!ok) {
        glGetShaderInfoLog(shader, (Int)sizeof(log), 0, log);
      } else {
        glAttachShader(program, shader);
      }
      glDeleteShader(shader);
      free(source);
    }
    ULONGLONG start = GetTickCount64();
    if (ok) {
      glLinkProgram(program); // D3D/FXC shader compiler runs here
      glGetProgramiv(program, 0x8B82, &ok);
      if (!ok) glGetProgramInfoLog(program, (Int)sizeof(log), 0, log);
    }
    ULONGLONG elapsed = GetTickCount64() - start;
    glDeleteProgram(program);
    flatten_log(log);
    printf("%llu %s %s %s\n", (unsigned long long)elapsed, argv[i], ok ? "ok" : "FAILED", log);
  }
  return 0;
}

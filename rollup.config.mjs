import { spawn } from "node:child_process";
import svelte from "rollup-plugin-svelte";
import commonjs from "@rollup/plugin-commonjs";
import resolve from "@rollup/plugin-node-resolve";
import json from "@rollup/plugin-json";
import terser from "@rollup/plugin-terser";
import livereload from "rollup-plugin-livereload";

const production = !process.env.ROLLUP_WATCH;

function serve() {
  let server;

  function toExit() {
    if (server) server.kill(0);
  }

  return {
    name: "serve",
    writeBundle() {
      if (server) return;
      server = spawn("npm run start -- --dev", {
        stdio: ["ignore", "inherit", "inherit"],
        shell: true,
      });

      process.on("SIGTERM", toExit);
      process.on("exit", toExit);
    },
  };
}

/**
 * Collects every imported .css file (component CSS emitted by
 * rollup-plugin-svelte and the Carbon stylesheet) into one asset, in import
 * order. Replaces rollup-plugin-css-only, which does not support Rollup 5.
 */
function css({ output }) {
  const styles = new Map();

  return {
    name: "css",
    transform: {
      filter: { id: /\.css$/ },
      handler(code, id) {
        styles.set(id, code);
        return { code: "", map: { mappings: "" }, moduleSideEffects: "no-treeshake" };
      },
    },
    generateBundle() {
      const ordered = [];
      const seen = new Set();
      const visit = (id) => {
        if (seen.has(id)) return;
        seen.add(id);
        const info = this.getModuleInfo(id);
        if (!info) return;
        info.importedIds.forEach(visit);
        if (styles.has(id)) ordered.push(styles.get(id));
      };
      for (const id of this.getModuleIds()) {
        if (this.getModuleInfo(id)?.isEntry) visit(id);
      }
      this.emitFile({ type: "asset", fileName: output, source: ordered.join("\n") });
    },
  };
}

export default {
  input: "src/main.js",
  output: {
    sourcemap: true,
    format: "iife",
    name: "app",
    file: "public/build/bundle.js",
  },
  plugins: [
    svelte({
      compilerOptions: {
        // enable run-time checks when not in production
        dev: !production,
        // Carbon still ships Svelte 4 (legacy mode) components; only report
        // warnings for our own code
        warningFilter: (warning) => !warning.filename?.includes("node_modules"),
      },
    }),
    // we'll extract any component CSS out into
    // a separate file - better for performance
    css({ output: "bundle.css" }),

    json(),

    // If you have external dependencies installed from
    // npm, you'll most likely need these plugins. In
    // some cases you'll need additional configuration -
    // consult the documentation for details:
    // https://github.com/rollup/plugins/tree/master/packages/commonjs
    resolve({
      browser: true,
      dedupe: ["svelte"],
      exportConditions: ["svelte"],
    }),
    commonjs(),

    // In dev mode, call `npm run start` once
    // the bundle has been generated
    !production && serve(),

    // Watch the `public` directory and refresh the
    // browser on changes when not in production
    !production && livereload("public"),

    // If we're building for production (npm run build
    // instead of npm run dev), minify
    production && terser(),
  ],
  onwarn(warning, warn) {
    // circular imports inside Svelte's own runtime are expected
    if (warning.code === "CIRCULAR_DEPENDENCY" && warning.ids?.every((id) => id.includes("node_modules"))) return;
    warn(warning);
  },
  watch: {
    clearScreen: false,
  },
};

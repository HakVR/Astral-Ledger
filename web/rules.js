// Rust owns computation. Keep one synchronous WASM instance for the sheet and exports.
window.rules = (() => {
  const bytes = Uint8Array.from(atob(window.ledgerModule), c => c.charCodeAt(0));
  delete window.ledgerModule;
  const { exports: engine } = new WebAssembly.Instance(new WebAssembly.Module(bytes), {
    env: { random: () => Math.random() }
  });
  const encoder = new TextEncoder(), decoder = new TextDecoder();
  return (operation, args) => {
    const request = encoder.encode(JSON.stringify([operation, args]));
    const offset = engine.input(request.length);
    new Uint8Array(engine.memory.buffer, offset, request.length).set(request);
    const size = engine.evaluate();
    return JSON.parse(decoder.decode(new Uint8Array(engine.memory.buffer, engine.output(), size)));
  };
})();

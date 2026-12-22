// Rust owns computation. Keep one synchronous WASM instance for the sheet and exports.
window.rules = (() => {
  function decodeModule(base64) {
    if (typeof Uint8Array.fromBase64 === 'function') return Uint8Array.fromBase64(base64);
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }
  const bytes = decodeModule(window.ledgerModule);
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

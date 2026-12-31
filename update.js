// Only packaged HTTPS builds carry the version meta tag.
export function updates(mode, unavailable = () => false) {

  const button = document.querySelector("#update");
  const sw = navigator.serviceWorker;
  if (!document.querySelector('meta[name="version"]') || !sw) return () => {};
  let ready,
    queued = false,
    applying = false;
  const active = () => ["play", "paused"].includes(mode());
  function display() {
    document.querySelector("#start").disabled = applying || unavailable();
    button.hidden = !ready;
    if (!ready) return;
    button.textContent = applying
      ? "Updating…"
      : queued
        ? "Update queued · Cancel"
        : (active() ? "Update after finish" : "Update now") +
          " · v" +
          ready.version;
  }
  function apply() {
    if (!ready || applying || active()) return;
    applying = true;
    display();
    ready.worker.postMessage("apply");
    setTimeout(() => {
      applying = queued = false;
      display();
    }, 15000);
  }
  button.onclick = () => {
    if (applying) return;
    if (active()) {
      queued = !queued;
      display();
    } else apply();
  };
  sw.addEventListener("controllerchange", () => {
    if (applying && !active()) location.reload();
    else {
      applying = false;
      ready = null;
      queued = false;
      display();
    }
  });
  sw.register("./sw.js", { updateViaCache: "none" })
    .then((reg) => {
      function inspect() {
        const worker = reg.waiting;
        if (!worker || !sw.controller || worker === ready?.worker) return;
        const channel = new MessageChannel();
        channel.port1.onmessage = ({ data }) => {
          channel.port1.close();
          if (
            worker !== reg.waiting ||
            !data ||
            data === document.querySelector('meta[name="version"]').content
          )
            return;
          ready = { worker, version: data };
          display();
        };
        worker.postMessage("version", [channel.port2]);
      }
      function watch() {
        const worker = reg.installing;
        worker?.addEventListener("statechange", inspect);
        inspect();
      }
      reg.addEventListener("updatefound", watch);
      watch();
      const check = () => {
        if (document.hidden) return;
        inspect();
        if (navigator.onLine) reg.update().catch(() => {});
      };
      setInterval(check, 300000);
      document.addEventListener("visibilitychange", check);
      window.addEventListener("online", check);
      window.addEventListener("pageshow", check);
    })
    .catch(console.warn);
  return () => {
    display();
    if (queued && mode() === "finish") apply();
  };
}

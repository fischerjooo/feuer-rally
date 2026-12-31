// Only packaged HTTPS builds carry the version meta tag.
export function updates(unavailable = () => false, lock = () => {}) {

  const button = document.querySelector("#update");
  const sw = navigator.serviceWorker;
  if (!document.querySelector('meta[name="version"]') || !sw) return () => {};
  let ready, timer, applying = false, reloading = false, failed = false;
  function display() {
    document.querySelector("#start").disabled = applying || unavailable();
    button.hidden = !ready;
    button.disabled = applying;
    if (!ready) return;
    button.textContent = applying ? "Updating…" :
      (failed ? "Retry update" : "Update now") + " · v" + ready.version;
  }
  function reload() {
    if (reloading) return;
    reloading = true;
    clearTimeout(timer);
    location.reload();
  }
  function retry() {
    if (reloading) return;
    clearTimeout(timer);
    applying = false;
    lock(false);
    failed = true;
    display();
  }
  button.onclick = () => {
    if (!ready || applying || reloading) return;
    applying = true;
    lock(true);
    display();
    if (ready.worker === sw.controller) return reload();
    timer = setTimeout(retry, 15000);
    try {
      ready.worker.postMessage("apply");
    } catch {
      retry();
    }
  };
  sw.addEventListener("controllerchange", () => {
    if (applying) reload();
    else if (ready) {
      // Another tab activated the build. Leave this run alone until tapped.
      if (sw.controller !== ready.worker) ready = null;
      else failed = false;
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
          failed = false;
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
  return display;
}

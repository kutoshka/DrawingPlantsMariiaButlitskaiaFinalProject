
const VERSION = "v1";
const CACHE = "drawing-plants-" + VERSION;


const ASSETS = [
    "./",
    "./index.html",
    "./something.html",
    "./css/style1.css",
    "./css/style.css",
    "./css/bgfd.png",
    "./draw.js",
    "./assets/tools.svg",
    "./assets/toolsref.svg",
    "./manifest.json",
    "./assets/icon.svg",
    "./assets/gridd.svg",
    "./assets/colors.svg",
    "./assets/colors2.svg",
    "./assets/readyspeed.mp4",
    "./assets/1.jpg",
    "./assets/strw.png",
    "./assets/appiconbig.png",
    "./assets/appiconsmall.png",
    "./vendor/bootstrap/bootstrap.min.css",
    "./vendor/bootstrap/bootstrap.bundle.min.js"
];


self.addEventListener("install", function (event) {
    event.waitUntil(
        caches.open(CACHE).then(function (cache) {
            return Promise.all(ASSETS.map(function (url) {
                return cache.add(url).catch(function (err) {
                    console.warn("[sw] could not cache:", url, err);
                });
            }));
        }).then(function () {
            return self.skipWaiting();
        })
    );
});

self.addEventListener("activate", function (event) {
    event.waitUntil(
        caches.keys().then(function (names) {
            return Promise.all(
                names
                    .filter(function (name) { return name !== CACHE; })
                    .map(function (name) { return caches.delete(name); })
            );
        }).then(function () {
            return self.clients.claim();
        })
    );
});

self.addEventListener("fetch", function (event) {
    if (event.request.method !== "GET") return;

    event.respondWith(
        caches.match(event.request).then(function (cached) {
            if (cached) return cached;

            return fetch(event.request).catch(function () {
                if (event.request.mode === "navigate") {
                    return caches.match("./index.html").then(function (indexResponse) {
                        return indexResponse || new Response("Offline", {
                            status: 503,
                            statusText: "Service Unavailable",
                            headers: { "Content-Type": "text/plain" }
                        });
                    });
                }

                return new Response("", {
                    status: 503,
                    statusText: "Service Unavailable"
                });
            });
        })
    );
});

/* JS/common.js — Shared shell utilities (toast, theme toggle, user menu, mega menus, scroll reveals, smooth nav). */

/* Toast helper */
let toastTimer = null;
function toast(msg) {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.className = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2400);
}


/* Theme toggle (persisted under linux_lighthouse_theme) */
(() => {
  const themeBtn = document.getElementById("theme");
  if (!themeBtn) return;
  themeBtn.onclick = () => {
    const r = document.documentElement;
    const dark = r.dataset.theme
      ? r.dataset.theme === "dark"
      : matchMedia("(prefers-color-scheme:dark)").matches;
    const next = dark ? "light" : "dark";
    r.dataset.theme = next;
    try {
      localStorage.setItem("linux_lighthouse_theme", next);
    } catch (e) {}
  };
})();


/* User profile dropdown */
      (() => {
        const menu = document.getElementById("userMenu"),
          btn = document.getElementById("userMenuBtn"),
          drop = document.getElementById("userMenuDropdown");
        if (!menu || !btn || !drop) return;
        const setOpen = (open) => {
          if (open) {
            if (window.__escbashMegaMenu) window.__escbashMegaMenu.closeAll(drop);
          }
          drop.classList.toggle("open", open);
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        };
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          setOpen(!drop.classList.contains("open"));
        });
        drop.addEventListener("click", (e) => {
          const item = e.target.closest("[data-user-action]");
          if (!item) return;
          if (item.dataset.userAction === "account")
            toast("Account: K subramanyeshwara");
          setOpen(false);
        });
        document.addEventListener("click", (e) => {
          if (drop.classList.contains("open") && !menu.contains(e.target))
            setOpen(false);
        });
        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && drop.classList.contains("open")) {
            setOpen(false);
            btn.focus();
          }
        });
      })();


/* Shared mega-dropdown helper + Roadmaps mega dropdown */
      (() => {
        const closeAll = (exceptDrop) => {
          let hadOpen = false;
          document.querySelectorAll(".cm-panel.open").forEach((other) => {
            if (other !== exceptDrop) {
              other.classList.remove("open");
              hadOpen = true;
            }
          });
          document
            .querySelectorAll('.nav-link.course-trigger[aria-expanded="true"]')
            .forEach((b) => {
              const cid = b.getAttribute("aria-controls");
              if (!exceptDrop || cid !== exceptDrop.id) {
                b.setAttribute("aria-expanded", "false");
              }
            });
          if (!exceptDrop || exceptDrop.id !== "userMenuDropdown") {
            const uDrop = document.getElementById("userMenuDropdown");
            const uBtn = document.getElementById("userMenuBtn");
            if (uDrop) uDrop.classList.remove("open");
            if (uBtn) uBtn.setAttribute("aria-expanded", "false");
          }
          return hadOpen;
        };

        window.__escbashMegaMenu = {
          closeAll,
          init(opts) {
            const headerInner = document.querySelector(".header-inner");
            const btn = document.getElementById(opts.btnId);
            const drop = document.getElementById(opts.dropId);
            const grid = document.getElementById(opts.gridId);
            const cli = document.getElementById(opts.cliId);
            if (!headerInner || !btn || !drop || !grid || !cli) return null;

            const renderTab = (tabKey) => {
              const track = opts.tracks[tabKey] || opts.tracks[opts.defaultTab];
              drop.querySelectorAll(".cm-tab").forEach((tab) => {
                const on = tab.dataset.cmTab === tabKey;
                tab.classList.toggle("active", on);
                tab.setAttribute("aria-selected", on ? "true" : "false");
              });
              cli.textContent = "root@escbash:~# ls " + track.path;
              const frag = document.createDocumentFragment();
              track.items.forEach((item) => frag.appendChild(opts.buildCard(item)));
              grid.replaceChildren(frag);
            };

            const positionPanel = () => {
              if (window.innerWidth <= 768) {
                drop.style.left = "";
                drop.style.width = "";
                return;
              }
              const hRect = headerInner.getBoundingClientRect();
              const bRect = btn.getBoundingClientRect();
              const lastLink = headerInner.querySelector(".nav-links > :last-child");
              const lRect = lastLink ? lastLink.getBoundingClientRect() : bRect;
              const maxW = Math.max(320, hRect.width - 24);
              let left = Math.round(bRect.left - hRect.left);
              let width = Math.round(lRect.right - bRect.left);
              if (width < 600) width = Math.min(640, maxW);
              if (left + width > hRect.width - 12) {
                left = Math.max(12, Math.round(hRect.width - width - 12));
              }
              drop.style.left = left + "px";
              drop.style.width = width + "px";
            };

            const setOpen = (open) => {
              if (open) {
                closeAll(drop);
                positionPanel();
              }
              drop.classList.toggle("open", open);
              btn.setAttribute("aria-expanded", open ? "true" : "false");
            };

            renderTab(opts.defaultTab);

            btn.addEventListener("click", (e) => {
              e.stopPropagation();
              setOpen(!drop.classList.contains("open"));
            });

            drop.addEventListener("click", (e) => {
              e.stopPropagation();
              const tab = e.target.closest(".cm-tab");
              if (tab) {
                renderTab(tab.dataset.cmTab);
                return;
              }
              const card = e.target.closest(".cm-card");
              if (card) {
                setOpen(false);
                opts.onCardClick(card);
                return;
              }
              if (e.target.closest("#" + opts.allLinkId)) {
                e.preventDefault();
                setOpen(false);
                opts.onAllClick();
              }
            });

            document.addEventListener("click", (e) => {
              if (
                drop.classList.contains("open") &&
                !drop.contains(e.target) &&
                !btn.contains(e.target)
              ) {
                setOpen(false);
              }
            });

            document.addEventListener("keydown", (e) => {
              if (e.key === "Escape" && drop.classList.contains("open")) {
                setOpen(false);
                btn.focus();
              }
            });

            window.addEventListener("resize", () => {
              if (drop.classList.contains("open")) positionPanel();
            });

            return { setOpen, renderTab, positionPanel };
          },
        };

        const ROADMAP_TRACKS = {
  "all": {
    "path": "/roadmaps",
    "items": [
      {
        "id": "ai-engineer",
        "title": "AI engineer",
        "meta": "12 courses \u00b7 120 h",
        "accent": "violet",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z\"/><path d=\"M5.5 16.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "devops-engineer",
        "title": "DevOps engineer",
        "meta": "14 courses \u00b7 110 h",
        "accent": "cyan",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "sre-engineer",
        "title": "SRE engineer",
        "meta": "11 courses \u00b7 95 h",
        "accent": "green",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.95\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><polyline points=\"22 12 18 12 15 20 9 4 6 12 2 12\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "security-engineer",
        "title": "Security engineer",
        "meta": "13 courses \u00b7 105 h",
        "accent": "blue",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/><path d=\"M9 12l2 2 4-4\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "data-engineer",
        "title": "Data engineer",
        "meta": "7 courses \u00b7 96 h",
        "accent": "teal",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><ellipse cx=\"12\" cy=\"5\" rx=\"8\" ry=\"3\"/><path d=\"M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5\"/><path d=\"M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6\"/></svg>",
        "active": true,
        "href": "roadmap-data.html"
      },
      {
        "id": "cloud-engineer",
        "title": "Cloud engineer",
        "meta": "10 courses \u00b7 90 h",
        "accent": "sky",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z\"/></svg>",
        "active": false,
        "href": null
      }
    ]
  },
  "engineering": {
    "path": "/roadmaps/engineering",
    "items": [
      {
        "id": "devops-engineer",
        "title": "DevOps engineer",
        "meta": "14 courses \u00b7 110 h",
        "accent": "cyan",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "cloud-engineer",
        "title": "Cloud engineer",
        "meta": "10 courses \u00b7 90 h",
        "accent": "sky",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z\"/></svg>",
        "active": false,
        "href": null
      }
    ]
  },
  "ops": {
    "path": "/roadmaps/ops",
    "items": [
      {
        "id": "devops-engineer",
        "title": "DevOps engineer",
        "meta": "14 courses \u00b7 110 h",
        "accent": "cyan",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "sre-engineer",
        "title": "SRE engineer",
        "meta": "11 courses \u00b7 95 h",
        "accent": "green",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.95\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><polyline points=\"22 12 18 12 15 20 9 4 6 12 2 12\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "security-engineer",
        "title": "Security engineer",
        "meta": "13 courses \u00b7 105 h",
        "accent": "blue",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"/><path d=\"M9 12l2 2 4-4\"/></svg>",
        "active": false,
        "href": null
      }
    ]
  },
  "data": {
    "path": "/roadmaps/data-ai",
    "items": [
      {
        "id": "ai-engineer",
        "title": "AI engineer",
        "meta": "12 courses \u00b7 120 h",
        "accent": "violet",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9L12 3z\"/><path d=\"M5.5 16.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z\"/></svg>",
        "active": false,
        "href": null
      },
      {
        "id": "data-engineer",
        "title": "Data engineer",
        "meta": "7 courses \u00b7 96 h",
        "accent": "teal",
        "icon": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.85\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><ellipse cx=\"12\" cy=\"5\" rx=\"8\" ry=\"3\"/><path d=\"M4 5v6c0 1.66 3.58 3 8 3s8-1.34 8-3V5\"/><path d=\"M4 11v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6\"/></svg>",
        "active": true,
        "href": "roadmap-data.html"
      }
    ]
  }
};

        window.__escbashMegaMenu.init({
          btnId: "roadmapMenuBtn",
          dropId: "roadmapMenuDropdown",
          gridId: "rmGrid",
          cliId: "rmCli",
          allLinkId: "rmAllLink",
          tracks: ROADMAP_TRACKS,
          defaultTab: "all",
          buildCard(r) {
            const card = document.createElement("button");
            card.type = "button";
            card.className = "cm-card" + (r.active ? " active" : "");
            card.dataset.roadmapName = r.title;
            if (r.href) card.dataset.roadmapHref = r.href;

            const wrap = document.createElement("div");
            wrap.className = "cm-logo-wrap rm-icon-tile rm-icon-" + r.accent;
            wrap.innerHTML = r.icon;

            const meta = document.createElement("div");
            meta.className = "cm-meta";
            const title = document.createElement("div");
            title.className = "cm-title";
            title.textContent = r.title;
            title.title = r.title;
            const sub = document.createElement("div");
            sub.className = "cm-sub";
            sub.textContent = r.meta;
            meta.appendChild(title);
            meta.appendChild(sub);

            card.appendChild(wrap);
            card.appendChild(meta);
            return card;
          },
          onCardClick(card) {
            const href = card.dataset.roadmapHref;
            if (href) {
              if (/(?:^|\/)roadmap-data\.html$/i.test(location.pathname) && href === "roadmap-data.html") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              } else if (window.__escbashGo) {
                window.__escbashGo(href, { fromMenu: true });
              } else {
                window.location.href = href;
              }
            } else if (typeof toast === "function") {
              toast(card.dataset.roadmapName + " roadmap coming soon.");
            }
          },
          onAllClick() {
            if (/(?:^|\/)roadmap\.html$/i.test(location.pathname)) {
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else if (window.__escbashGo) {
              window.__escbashGo("roadmap.html", { fromMenu: true });
            } else {
              window.location.href = "roadmap.html";
            }
          },
        });
      })();


/* Courses mega dropdown */
      (() => {
        const headerInner = document.querySelector(".header-inner");
        const btn = document.getElementById("courseMenuBtn");
        const drop = document.getElementById("courseMenuDropdown");
        const grid = document.getElementById("cmGrid");
        const cli = document.getElementById("cmCli");
        const allLink = document.getElementById("cmAllLink");
        if (!headerInner || !btn || !drop || !grid || !cli) return;

        const ICONS = {
          tuxPng:
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAOjUlEQVR4AexbCXBUVRY9v7uzkIBskYEYQATCIhgBFZVFYEYKyqgU4oYIOEIV6rDIqIyjojJizQiluM8wgrgBssOACJRSsiogmBDWhIRAWLMSIGune875SUunk+50oNNapal3/3vvvu3e8+7bOxb8xv9+B+A3bgD4pS2gPjugN6kfqS+pMSmo7pcCYBC13EM6T9pM2kj6jpRDmke6kRQU90sA8BY1W0uqVsno6OhRhmEInBnMU+cu2ABI8UnetGrUqBHuv/9+DBo0CFar9Rnm+5JUpy6YAIyjJjJ9etW7Bg0aIC8vD9nZ2QgPD1emB/iZQqozF0wAHq1JixMnTmDBggXYsWMHLl686Mo+lYE6mxyDBYC683Yq4tM5HA6UlJR45okg4yFSnbhgAdDaJT3HNtq3b++KVvEHDx6MXr16efI1FDx5AYkHC4AGkrZZs2YYP348YmJicM8994hl0tVXX40PP/wQ8+bNQ3x8PGJjYxEWFmamVXz60LeSAu6CBUA9Sb5hwwZMmzYNa9aswcmTJ8Uyaffu3Rg5ciQefvhhjBo1CiNGjDD5bh8p39YtHrBgsABwSOKGDRvioYcewtq1a7FlyxaxMHDgQNMili9fjieeeAKTJk3CHXfc4VoFzDwVn4YVfkC9YAFQLKlXrVqFbt26QT2ueI8ePZCfn68gXn31VeTk5Gj9N2nGjCr7IO0SzbyB/AQLAHNN69q1K6ZPn47zB5aiZEs4tr/7IzbO+B55GwyEOu1YsWIFNm3aZOq3bt0603f72NzClx30LGjxZNRR3Ozmnj17YuGzzTDlwYP4bj0QEt4BKSlAPvs28Ys0XOBpYNmrZbDb7Vi6dKmnKD+vJJ4JVxK3XEnhWpSlisDKKZGIH3QW0W2B+AdY2hKGLl2BVoxbQjsgskFbdLz2MMq+D2FiFdejCicAjGABUBgVgaJ+A5yIbOiSmko68wAn4yGxgMH9jrMYr0wD8s4BTULh+XeXJyMQ8WABgBIH8krtFFkK04OzFCg7BlivZSwUm75NwCtTMzBkCHDVVUBOCdl0jzzyCEJCCBagnWQLsgLqggZAfhHO7P4BmP8xMPt9IHEv8MknwBv/TMebbyRh/34HXpoKXEc8lqy/iSAQBaqqQ5H2Bp07dzYY1cChFzgXNAAocsz5uM9gD2uNgYOBzZzwtAKOGOHExAnA0HvJ2xiJkrhMxE9ej9mzZ7MIcOzYMTidTjRp0kTxKfwEdDUIFgBtKHjT66+/HnGjVmLDDzehZ3fgrjuBc5nApq8NnGu/D7c/nYOoqCg0btwYd999N2w2G7R7nDNnjmvjpCEwmnUFzAULgPctFgu0D+jUqRO63PcO9tSbja2OT5HVfhNixxxH2/YdERp6aeaLiIhAYmJidYpOJ/PnqZThK3LBAEA9NjgzM9PsUSkpS9AuULtChaOjoyGAPDVp166dJ0vxZvy8TQqIq2sAdO/3ofb4MmuXxFdxmpfiHTp0MMc27wBdSZV8zf5z586txKuIjKI/hHTFri4B0BF4OSUMnzp1KjyV1HFXCjLdpxs2bJi39M+YUK2JkO+3q0sA/ksprtU9n2Zxhv1y58+fx9GjR5GUlIRDhw4hMjKyCngVFelNYVlF+LK9ugKACx0elFQDBgzAtm3bIMUUF6XwALB582bs2aPbb3HKSXcE27dvN2d+3QvqYLR69Wrs3ctNQ3kWzy830njJk1mbeF0AoA3LTJcQ9957L/r27VvpfK/JrU+fPubR2JVPvibD3r17Q2ktW7Y0b4XOnDkD3RQrXXzdFSjsRi8wfB3pslxdAHAfx3vnFi1amIoPHz4cuvLyZ7xLAy1/HTt2xJ133gntBbQBSk5Oxq5duyCr0f1B69aVDoZhLPc66bJcXQAwVrO7TH7lypVmL16WZCyklWPo0KGQwppLyDLfDHJzcyGgFK8gbZGvrwhX8mqKBBqAaK7nA0mYMmUKdAVWkwA1pdOa0L9/f2hIzJw509wsCZguXbq4F9Wwe96d4W840AA83rZtW3PMTpw40dvs7a9slfLVq1cPOhSlpqYiPT3dXB1atWrlnud+RuqRauUCDcC4wsJCnD592tNEayWUt8xaEvV4onQ9n+ktUeEKCqV/6a6dEX9cIAHQOIw+deoUdLenBxBvAmhC85bmi6/DkStdS6lAcMUr/CEVvt9eIAH4u8xfS9xtt93mUwAJ7zODl0TNB64kWZr2Da54hd+twvfbCxQAI9liXNOmTU3Tl6kyXq07e/YsSkt5G1Rtqm+mOwDdu3eH5gWPEh084jVGAwXA39SS1mgJpVVA8eooIyOjOnateZoACwoKqivXvDqmN16gANDrL44cOWIeeX3t/YuKirzJUiPfVa8sLCEhwbw48dgPqA7etMrzjwICQMYSxJTxvu/iplK++Z3ACy9od1q9ALIQlyLV5/DOLSsrM1+W4+LizGGkrTPvCjFunH57YZbbyG+tEL5iABLfx9ZrWiPEYotBSFgbHJ5/BINarzQFpDBV3DXXXOO65a2S5o1RtLMRsKczQvd3wT03JJuHq+PHj2Pfvn3mFlmHpZjoKBxdhFu81eGNf0UAOAEj9kZeV9vaA7ZmgLUxDNu1GNDzCMaMGVPdjx2gJ3KtFKjFX6iF1+J8RDEs9RHORj2LZhzYhkOLG6F1bNdI3p8anum+4hZfib7S3hqCRnv/g1LzGd+IZFa1S7I0gtUGfPDnT81zgNtPXZin3N18883lAT++Gi5l9izAcRoXzv2EhOTKhUItwN4VTkREEiSCk/optlfO4TvG4r4zuKcufgzxB+fCnrcezlHjkNvpBlhhacosVJxf0xkWwNqOW1Xe9s4C6tevb+4MzbRafqR8WloaCvRrQgLgKAMm8oLoyb5Apz8AQ7nqb+YjcmSEAZQeBOxJgAW6ifK7JUrrX95/RaFB/OP4Xwcq3bCpDY2jAFsoHy8sNH3DcKuEYVkEn7p63VrO1tFYN7yubWw5t+av8us+IJdX58rNyyF05Jlv9H3Ax88Br08CbrjFgMXWFQghGqTrurTshFr8WfzNGxOP+8JCmdvKU5iVDdrYoJWvmobOH1SaST87wwrY2sBC77zmZSZo5l64cCFD/jvtJ7TM5WRzBDgAK+tr0RLoyjeF7txs8iYd4Q2or0HzVyeILFGGc3cb5vavHYt/2YDsM1hWpmoNfgwWcxGMaqoQj/cU1laoT4N8dmh5ltGjR0O9Wh6r+WsYBgRCMRc2mT/4Z7UYCK8XghB2hsVqIyeEdMmBY4CTMUGI1QhS77gnVglTkyq8ahkT1iLfSd1hPwGYgWqzXWJSeFibmPHpzwBPPfUUdu7cCcMwTJ4/H637S5csgp07Z4faVqEQWqBIlmjjeDBoFuJXIrZhJfKJcQUnF2FRpSSPiN8AsJzgBmRu8PePwlnbmb310qAPoGFgGBTOj+KyFJ39P3nvNa4moCWwkLUNytun2FwWYUgkA97/LGjcAkPg4481+Ui9lCQ7i7Dpa2GvGv4WYwWmkEBUMyfSE1aT4dvJbnXSe++998yfy/XlzX8kO9OqtjW5wpfC7nU7AUch6vUBB4s7v3LYH03YjQhPX4S08s6jAHrbh2xSVLnCqjH1EmAxgLzv7zZ/FCXTds8npXVC1I+kZs2aBU18ulFSnh7s9Ij6oNoazjW1R6U5PJ2OYhQU7Ckyuh2U7PD15w8Awt7WpCm4HwXX2kOk/UAZ1yb7GcB5kcRB6uQiDQrALJVdeRPcoSGMNQ2Ma4jmzZvj0UcfxdixY80H0yZ8+g7lw6iO05MnT65UPIqtlhsclXe6/8JC2dQe+SCfSjvtJ5GcuKc0sltSTORtzubMUY4+A95cuXTeUt34y+bjyYsXAB3migrtKLqYgaKCkygtPAhHCV9xtQkpyyAYxSQKJKGcJQwTKMpZQoz0M+DeNOmsrCx8/vnn+Oijj8wXoLy8PLeWKgetlLCoECgpZb1lOQSeQji1LJDKzgL2o3AWJyA9Jcn58ounp8SORCdmZ4s0GpgEX3+s3leymSaIHaPmYGVUP1w35wOsWrcUpZs3AAm7gKQfgbQDQE6mQDkLe1ESpU0ASglKKcP2U+A1IU6kA+e4np/ON+v0/FAz6PlnDxNYGGn0U0gopN4XWCbzNFBcnMUFiOyyFDjK9qMgPwOHE3KxaiHy+41F/3+shSYZyStzlC9SNV7JHwDYdxCVEPPivyzA5CGz0G3gNPT407PoN2cxXv9qDXZs/Aql278FUvcBp08SkCwnsjKdOMVV8/gR4BgpnZ21NhGzKc1o0g0k7qggX/8zpN/HjiXvSdIY0gTS8LQzSM2iEZ2pqCc92YHUg8VI2unEVm6yFi/FF0PexICjeeCBAYQLNDtTXsksYjXenT8AOFmcVgXqD/kFjHPg4+IFO3Le/w7LJiziFv1d/HHgy+j/zTf4aeu3cO7aCuxjfx7mdJFykACkIv+1VeiTU4RZAPQ7WfW6bN9F7GfQvk1S+BzznfhsGyZlnkKpLCiZlnaEdaXQT94Px5L1GP/iGsxgPskjuUSSUbKKmOTb+QOAahAIqtwl4HkyJaRIguYxnmNnxz85H48Newc9hs/ErVt+wL/3JmDrgYOY99cluPXQWdA2oDIi1aVe40wKlVfcVa/qzAWQm5aL408vQK8de/FWSiq2Je3H2g078Nywd9F19nasY55zJNWnsgJC9UhWycwk385fAFy1yKTUkBoVSXBTUGaQr17NZjg7uxCnXlyF18d/iQefWYnnsy+YJqr855gugUXqJZmstzrN+rILcPa1r/H2hC8xfNJijJu5HvNZh9Ly6ItUl6te1Ue2f662ALhqZWdDKKtRCWIqzUSFRa64py+Q1EMaq549JHDVg1LIVYd8kepx+Z5h5VedKk8RaucuFwD3VqSIAJFSAkVKuEhx9bKEc7gXqiGsvCqj8ay6pKCsRL7i4itd+WqoyndyIADw3cKvPPV3AH7lHVSjeFea4f8AAAD//5oaRQoAAAAGSURBVAMA1W2+vShxNrEAAAAASUVORK5CYII=",
          cisco:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMDQ5RkQ5IiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+Q2lzY288L3RpdGxlPjxwYXRoIGQ9Ik0xNi4zMzEgMTguMTcxVjE3LjA2bC0uMDIyLjAxYy0uMjUuMTIxLS41MjIuMTktLjgwMS4yMDNhMS4xODYgMS4xODYgMCAwMS0uODA2LS4yMzcgMS4wMzggMS4wMzggMCAwMS0uMzUyLS40OTggMS4yMSAxLjIxIDAgMDEtLjAyMy0uNjY3Yy4wNTItLjIyNS4xNzgtLjQyNi4zNTctLjU2OS4xNi0uMTM0LjM1NS0uMjE4LjU2Mi0uMjQyYTEuODUgMS44NSAwIDAxMS4wNjEuMTk4bC4wMjQuMDEzdi0xLjExN2wtLjA1MS0uMDE0YTIuODYyIDIuODYyIDAgMDAtMS4wMTEtLjEzMiAyLjM0IDIuMzQgMCAwMC0uOTAzLjIwNmMtLjI4Ny4xMzItLjU0LjMyNy0uNzM5LjU3MWEyLjIyMSAyLjIyMSAwIDAwLS4wNCAyLjcwNWMuMjk1LjM3OC43MDkuNjQ1IDEuMTc1Ljc1Ni40OTEuMTIgMS4wMDYuMTAyIDEuNDg3LS4wNTJsLjA4Mi0uMDIzTTUuMzM2IDE4LjE3MVYxNy4wNmwtLjAyMi4wMWMtLjI1LjEyMS0uNTIyLjE5LS44MDEuMjAzYTEuMTgzIDEuMTgzIDAgMDEtLjgwNi0uMjM3IDEuMDMgMS4wMyAwIDAxLS4zNTEtLjQ5OCAxLjIwMiAxLjIwMiAwIDAxLS4wMjQtLjY2N2MuMDUyLS4yMjUuMTc3LS40MjYuMzU3LS41NjkuMTYtLjEzNC4zNTUtLjIxOC41NjItLjI0MmExLjg1IDEuODUgMCAwMTEuMDYxLjE5OGwuMDI0LjAxM3YtMS4xMTdsLS4wNTEtLjAxNGEyLjg2MiAyLjg2MiAwIDAwLTEuMDExLS4xMzIgMi4zNDQgMi4zNDQgMCAwMC0uOTAzLjIwNiAyLjA4IDIuMDggMCAwMC0uNzQuNTcxIDIuMjI0IDIuMjI0IDAgMDAtLjA0MSAyLjcwNSAyLjExIDIuMTEgMCAwMDEuMTc2Ljc1NmMuNDkxLjEyIDEuMDA1LjEwMiAxLjQ4Ny0uMDUybC4wODMtLjAyM005LjI2IDE3LjI0OWwtLjAwNC45NTcuMDcuMDEyYy4yMi4wNDEuNDQxLjA2OS42NjQuMDg1LjE5NS4wMTkuMzkxLjAyMi41ODcuMDEyLjE4Ny0uMDE0LjM3Mi0uMDQ5LjU1MS0uMTA0LjIxLS4wNi40MDUtLjE2My41NzEtLjMwNWExLjE2IDEuMTYgMCAwMC4zMzMtLjQ3OCAxLjMxIDEuMzEgMCAwMC0uMDA3LS45NiAxLjA2OCAxLjA2OCAwIDAwLS4yOTgtLjQxNCAxLjI2MSAxLjI2MSAwIDAwLS40MzgtLjI1NWwtLjcyMi0uMjY4YS4zODguMzg4IDAgMDEtLjE5Ny0uMTg4LjI0NS4yNDUgMCAwMS4wMDgtLjIxOS4zODIuMzgyIDAgMDEuMTU0LS4xNDIuNzk4Ljc5OCAwIDAxLjI1Ny0uMDc0Yy4xNTMtLjAyMi4zMDgtLjAyMS40Ni4wMDUuMTguMDIuMzU4LjA1MS41MzMuMDk2bC4wMzguMDA4di0uODgzbC0uMDY5LS4wMTVhNC43NDkgNC43NDkgMCAwMC0uNTQzLS4wOTcgMi44NDQgMi44NDQgMCAwMC0uNzE0LS4wMDNjLS4zLjAyNy0uNTg1LjE0My0uODIxLjMzLS4xNi4xMjYtLjI4MS4yOTMtLjM1MS40ODQtLjEwNC4yOS0uMTA1LjYwOCAwIC44OTkuMDU0LjE0NS4xNC4yNzQuMjUyLjM4MS4wOTcuMDkzLjIwNy4xNzMuMzI3LjIzNi4xNTcuMDg0LjMyNC4xNDkuNDk3LjE5NS4wNTcuMDE3LjExNC4wMzUuMTcuMDU0bC4wODUuMDMxLjAyNC4wMWMuMDg0LjAzLjE2Mi4wNzguMjI2LjE0LjA0NS4wNDIuMDguMDk0LjEwMS4xNTFhLjMyNS4zMjUgMCAwMS4wMDEuMTYxLjMzOS4zMzkgMCAwMS0uMTY2LjE5OC44NTYuODU2IDAgMDEtLjI3NS4wODYgMi4wMzIgMi4wMzIgMCAwMS0uNDI3LjAyMSA1LjIwOCA1LjIwOCAwIDAxLS41NTctLjA3NCA5LjE5NSA5LjE5NSAwIDAxLS4yODctLjA2N2wtLjAzMy0uMDA2em0tMi40NzUuOTk1aDEuMDV2LTQuMTY3aC0xLjA1djQuMTY3em0xMi4xNjItMi45MzZhMS4wOTUgMS4wOTUgMCAwMTEuNTQxLjE1OCAxLjA5NCAxLjA5NCAwIDAxLS4xNTcgMS41NDFsLS4wMTcuMDE0YTEuMDk2IDEuMDk2IDAgMDEtMS4zNjctMS43MTNtLTEuNTI1Ljg1NGEyLjE5MyAyLjE5MyAwIDAwMi42NjYgMi4xMDcgMi4xMzkgMi4xMzkgMCAwMC43MDEtMy45MzcgMi4yMDcgMi4yMDcgMCAwMC0zLjM2NyAxLjgzTTIyLjk2MSAxMC43MjhhLjUyLjUyIDAgMDAxLjAzOSAwVjkuNTczYS41Mi41MiAwIDAwLTEuMDM5IDB2MS4xNTVNMjAuMTE3IDEwLjcyOGEuNTIyLjUyMiAwIDAwMS4wNDEgMFY4LjEzOWEuNTIxLjUyMSAwIDAwLTEuMDQgMHYyLjU4OU0xNy4yMzEgMTEuNzcxYS41MjEuNTIxIDAgMDAxLjAzOSAwVjYuMTdhLjUyLjUyIDAgMDAtMS4wMzkgMHY1LjYwMU0xNC4zOTMgMTAuNzI4YS41MjEuNTIxIDAgMDAxLjA0IDBWOC4xMzlhLjUyLjUyIDAgMDAtMS4wMzkgMHYyLjU4OU0xMS40OTQgMTAuNzI4YS41MjIuNTIyIDAgMDAxLjAzOSAwVjkuNTczYS41Mi41MiAwIDAwLTEuMDM5IDB2MS4xNTVNOC42MjQgMTAuNzI4YS41Mi41MiAwIDAwMS4wMzkgMFY4LjEzOWEuNTIuNTIgMCAwMC0xLjAzOSAwdjIuNTg5TTUuNzM3IDExLjc3MWEuNTIuNTIgMCAwMDEuMDM5IDBWNi4xN2EuNTIuNTIgMCAwMC0xLjAzOSAwdjUuNjAxTTIuODc2IDEwLjcyOGEuNTIyLjUyMiAwIDAwMS4wNCAwVjguMTM5YS41Mi41MiAwIDAwLTEuMDM5IDB2Mi41ODlNMCAxMC43MjhhLjUyMS41MjEgMCAwMDEuMDM5IDBWOS41NzNhLjUyLjUyIDAgMDAtMS4wMzkgMHYxLjE1NSIvPjwvc3ZnPg==",
          bash: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjMjkzMTM4IiBkPSJNMTEyLjIwNSAyNi4xMjkgNzEuOCAyLjE0MkExNS4zMjYgMTUuMzI2IDAgMCAwIDY0LjAwNSAwYy0yLjY4OCAwLTUuMzg2LjcxNy03Ljc5NiAyLjE1MkwxNS43OTUgMjYuMTRDMTAuOTc2IDI4Ljk5OSA4IDM0LjI4OSA4IDQwLjAxOHY0Ny45NzVjMCA1LjcyOSAyLjk2NyAxMS4wMTkgNy43OTYgMTMuODc4TDU2LjIgMTI1Ljg1OEExNS4xOTMgMTUuMTkzIDAgMCAwIDYzLjk5NSAxMjhhMTUuMzIgMTUuMzIgMCAwIDAgNy43OTYtMi4xNDJsNDAuNDE0LTIzLjk4N2M0LjgxOS0yLjg2IDcuNzk2LTguMTYgNy43OTYtMTMuODc4VjQwLjAwN2MwLTUuNzE4LTIuOTY3LTExLjAxOS03Ljc5Ni0xMy44Nzh6bS0zMS4yOSA3NC45MDcuMDYzIDMuNDQ4YzAgLjQxOC0uMjY3Ljg4OS0uNTg4IDEuMDZsLTIuMDQ2IDEuMTc4Yy0uMzIxLjE2LS42LS4wMzItLjYtLjQ1bC0uMDMyLTMuMzk0Yy0xLjc0NS43MjgtMy41MjMuOS00LjY0Ny40NS0uMjE0LS4wODYtLjMxLS4zOTctLjIyNS0uNzZsLjczOS0zLjExN2MuMDY0LS4yNDYuMTkzLS40OTMuMzY0LS42NDNhLjcyNi43MjYgMCAwIDEgLjE5My0uMTM5Yy4xMTctLjA2NC4yMzUtLjA3NS4zMzItLjAzMiAxLjIyLjQwNyAyLjc3My4yMTQgNC4yNzItLjUzNSAxLjkwNy0uOTY0IDMuMTgtMi45MTMgMy4xNi00Ljg0LS4wMjItMS43NTctLjk2NC0yLjQ3NC0zLjI2Ny0yLjQ5Ni0yLjkzNC4wMS01LjY3NS0uNTY3LTUuNzE4LTQuODk0LS4wMzItMy41NTUgMS44MS03LjI2IDQuNzQ0LTkuNTk1bC0uMDMyLTMuNDhjMC0uNDI4LjI1Ny0uOS41ODktMS4wN2wxLjk4LTEuMjY0Yy4zMjItLjE2MS42LjA0Mi42LjQ2bC4wMzMgMy40OGMxLjQ1Ni0uNTc4IDIuNzItLjczOCAzLjg2NS0uNDcuMjQ3LjA2My4zNjQuNDA2LjI1Ny44MDJsLS43NyAzLjA4NGExLjM3MiAxLjM3MiAwIDAgMS0uMzU0LjYyMi44MjUuODI1IDAgMCAxLS4yMDMuMTVjLS4xMDguMDUzLS4yMDQuMDY0LS4zLjA1My0uNTI1LS4xMTgtMS43NjctLjM4NS0zLjcyNy42LTIuMDU2IDEuMDM4LTIuNzczIDIuODI3LTIuNzYzIDQuMTU1LjAyMiAxLjU4NS44MjUgMi4wNjYgMy42MyAyLjExIDMuNzM4LjA2MyA1LjM0NCAxLjY5MSA1LjM4NyA1LjQ1LjA1MyAzLjY4NC0xLjkxNyA3LjY1Ny00LjkzNyAxMC4wNzd6bTI4LjIwNi02NC43ODdMNzAuODkgNTkuODZjLTQuNzY1IDIuNzg0LTguMjc4IDUuOTExLTguMjg4IDExLjY2MnY0Ny4xMDdjMCAzLjQzNyAxLjM5MiA1LjY2NSAzLjUyMyA2LjMxOGExMi44MSAxMi44MSAwIDAgMS0yLjEyLjIwNGMtMi4yMzkgMC00LjQ0NS0uNjEtNi4zODMtMS43NTdMMTcuMjE5IDk5LjQwOGMtMy45NTEtMi4zNDUtNi40MDMtNi43MjUtNi40MDMtMTEuNDI2VjQwLjAwN2MwLTQuNyAyLjQ1Mi05LjA4IDYuNDAzLTExLjQyNkw1Ny42MzQgNC41OTRhMTIuNTU1IDEyLjU1NSAwIDAgMSA2LjM4Mi0xLjc1NmMyLjIzOCAwIDQuNDQ0LjYxIDYuMzgyIDEuNzU2bDQwLjQxNSAyMy45ODdjMy4zMyAxLjk4MSA1LjU3OSA1LjM5NyA2LjIxIDkuMjQyLTEuMzYtMi44Ni00LjM4LTMuNjMtNy45MDItMS41NzR6Ii8+PHBhdGggZmlsbD0iIzRmYTg0NyIgZD0ibTEwMS42MTQgOTIuNjE5LTEwLjA2NiA2LjAxOGMtLjI2OC4xNi0uNDYuMzMyLS40Ni42NTN2Mi42MzVjMCAuMzIuMjE0LjQ2LjQ4MS4zbDEwLjIxNi02LjIxMmMuMjY4LS4xNi4zMS0uNDUuMzEtLjc3di0yLjMyNGMwLS4zMjItLjIxMy0uNDUtLjQ4MS0uM3oiLz48L3N2Zz4K",
          docker:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iIzNBNEQ1NCIgZD0iTTczLjggNTAuOGgxMS4zdjExLjVoNS43YzIuNiAwIDUuMy0uNSA3LjgtMS4zIDEuMi0uNCAyLjYtMSAzLjgtMS43LTEuNi0yLjEtMi40LTQuNy0yLjYtNy4zLS4zLTMuNS40LTguMSAyLjgtMTAuOGwxLjItMS40IDEuNCAxLjFjMy42IDIuOSA2LjUgNi44IDcuMSAxMS40IDQuMy0xLjMgOS4zLTEgMTMuMSAxLjJsMS41LjktLjggMS42Yy0zLjIgNi4yLTkuOSA4LjItMTYuNCA3LjgtOS44IDI0LjMtMzEgMzUuOC01Ni44IDM1LjgtMTMuMyAwLTI1LjUtNS0zMi41LTE2LjhsLS4xLS4yLTEtMi4xYy0yLjQtNS4yLTMuMS0xMC45LTIuNi0xNi42bC4yLTEuN2g5LjZWNTAuOGgxMS4zVjM5LjZoMjIuNVYyOC4zaDEzLjV2MjIuNXoiLz48cGF0aCBmaWxsPSIjMDBBQURBIiBkPSJNMTEwLjQgNTUuMWMuOC01LjktMy42LTEwLjUtNi40LTEyLjctMy4xIDMuNi0zLjYgMTMuMiAxLjMgMTcuMi0yLjggMi40LTguNSA0LjctMTQuNSA0LjdIMTguNmMtLjYgNi4yLjUgMTEuOSAzIDE2LjhsLjggMS41Yy41LjkgMS4xIDEuNyAxLjcgMi42IDMgLjIgNS43LjMgOC4yLjIgNC45LS4xIDguOS0uNyAxMi0xLjcuNS0uMi45LjEgMS4xLjUuMi41LS4xLjktLjUgMS4xLS40LjEtLjguMy0xLjMuNC0yLjQuNy01IDEuMS04LjMgMS4zaC0uNmMtMS4zLjEtMi43LjEtNC4yLjEtMS42IDAtMy4xIDAtNC45LS4xIDYgNi44IDE1LjQgMTAuOCAyNy4yIDEwLjggMjUgMCA0Ni4yLTExLjEgNTUuNS0zNS45IDYuNy43IDEzLjEtMSAxNi02LjctNC41LTIuNy0xMC41LTEuOC0xMy45LS4xeiIvPjxwYXRoIGZpbGw9IiMyOEI4RUIiIGQ9Ik0xMTAuNCA1NS4xYy44LTUuOS0zLjYtMTAuNS02LjQtMTIuNy0zLjEgMy42LTMuNiAxMy4yIDEuMyAxNy4yLTIuOCAyLjQtOC41IDQuNy0xNC41IDQuN2gtNjhjLS4zIDkuNSAzLjIgMTYuNyA5LjUgMjEgNC45LS4xIDguOS0uNyAxMi0xLjcuNS0uMi45LjEgMS4xLjUuMi41LS4xLjktLjUgMS4xLS40LjEtLjguMy0xLjMuNC0yLjQuNy01LjIgMS4yLTguNSAxLjRsLS4xLS4xYzguNSA0LjQgMjAuOCA0LjMgMzUtMS4xIDE1LjgtNi4xIDMwLjYtMTcuNyA0MC45LTMwLjktLjIuMS0uNC4xLS41LjJ6Ii8+PHBhdGggZmlsbD0iIzAyOEJCOCIgZD0iTTE4LjcgNzEuOGMuNCAzLjMgMS40IDYuNCAyLjkgOS4zbC44IDEuNWMuNS45IDEuMSAxLjcgMS43IDIuNiAzIC4yIDUuNy4zIDguMi4yIDQuOS0uMSA4LjktLjcgMTItMS43LjUtLjIuOS4xIDEuMS41LjIuNS0uMS45LS41IDEuMS0uNC4xLS44LjMtMS4zLjQtMi40LjctNS4yIDEuMi04LjUgMS40aC0uNGMtMS4zLjEtMi43LjEtNC4xLjEtMS42IDAtMy4yIDAtNC45LS4xIDYgNi44IDE1LjUgMTAuOCAyNy4zIDEwLjggMjEuNCAwIDQwLTguMSA1MC44LTI2SDE4Ljd2LS4xeiIvPjxwYXRoIGZpbGw9IiMwMTlCQzYiIGQ9Ik0yMy41IDcxLjhjMS4zIDUuOCA0LjMgMTAuNCA4LjggMTMuNSA0LjktLjEgOC45LS43IDEyLTEuNy41LS4yLjkuMSAxLjEuNS4yLjUtLjEuOS0uNSAxLjEtLjQuMS0uOC4zLTEuMy40LTIuNC43LTUuMiAxLjItOC42IDEuNCA4LjUgNC40IDIwLjggNC4zIDM0LjktMS4xIDguNS0zLjMgMTYuOC04LjIgMjQuMi0xNC4xSDIzLjV6Ii8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiMwMEFDRDMiIGQ9Ik0yOC40IDUyLjdoOS44djkuOGgtOS44di05Ljh6bS44LjhoLjh2OC4xaC0uOHYtOC4xem0xLjQgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMy0xMmg5Ljh2OS44aC05Ljh2LTkuOHptLjkuOGguOHY4LjFoLS44di04LjF6bTEuNCAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNCAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xeiIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjMjNDMkVFIiBkPSJNMzkuNiA1Mi43aDkuOHY5LjhoLTkuOHYtOS44em0uOS44aC44djguMWgtLjh2LTguMXptMS40IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMS40IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6Ii8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiMwMEFDRDMiIGQ9Ik01MC45IDUyLjdoOS44djkuOGgtOS44di05Ljh6bS44LjhoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMS40IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXoiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iIzIzQzJFRSIgZD0iTTUwLjkgNDEuNWg5Ljh2OS44aC05Ljh2LTkuOHptLjguOGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0xLjQgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0zLjEgMTAuNEg3MnY5LjhoLTkuOHYtOS44em0uOC44aC44djguMUg2M3YtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNCAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXoiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iIzAwQUNEMyIgZD0iTTYyLjIgNDEuNUg3MnY5LjhoLTkuOHYtOS44em0uOC44aC44djguMUg2M3YtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNCAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXoiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iIzIzQzJFRSIgZD0iTTYyLjIgMzAuMkg3MlY0MGgtOS44di05Ljh6bS44LjhoLjh2OC4xSDYzVjMxem0xLjUgMGguOHY4LjFoLS44VjMxem0xLjQgMGguOHY4LjFoLS44VjMxem0xLjUgMGguOHY4LjFoLS44VjMxem0xLjUgMGguOHY4LjFoLS44VjMxem0xLjUgMGguOHY4LjFoLS44VjMxeiIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjMDBBQ0QzIiBkPSJNNzMuNSA1Mi43aDkuOHY5LjhoLTkuOHYtOS44em0uOC44aC44djguMWgtLjh2LTguMXptMS40IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6bTEuNSAwaC44djguMWgtLjh2LTguMXptMS41IDBoLjh2OC4xaC0uOHYtOC4xem0xLjUgMGguOHY4LjFoLS44di04LjF6Ii8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNENEVFRjEiIGQ9Ik00OC44IDc4LjNjMS41IDAgMi43IDEuMiAyLjcgMi43IDAgMS41LTEuMiAyLjctMi43IDIuNy0xLjUgMC0yLjctMS4yLTIuNy0yLjcgMC0xLjUgMS4yLTIuNyAyLjctMi43Ii8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiMzQTRENTQiIGQ9Ik00OC44IDc5LjFjLjIgMCAuNSAwIC43LjEtLjIuMS0uNC40LS40LjcgMCAuNC40LjguOC44LjMgMCAuNi0uMi43LS40LjEuMi4xLjUuMS43IDAgMS4xLS45IDEuOS0xLjkgMS45LTEuMSAwLTEuOS0uOS0xLjktMS45IDAtMSAuOC0xLjkgMS45LTEuOU0xLjEgNzIuOGgxMjUuNGMtMi43LS43LTguNi0xLjYtNy43LTUuMi01IDUuNy0xNi45IDQtMjAgMS4yLTMuNCA0LjktMjMgMy0yNC4zLS44LTQuMiA1LTE3LjMgNS0yMS41IDAtMS40IDMuOC0yMSA1LjctMjQuMy44LTMgMi44LTE1IDQuNS0yMC0xLjIgMS4xIDMuNS00LjkgNC41LTcuNiA1LjIiLz48cGF0aCBmaWxsPSIjQkZEQkUwIiBkPSJNNTYgOTcuOGMtNi43LTMuMi0xMC4zLTcuNS0xMi40LTEyLjItMi41LjctNS41IDEuMi04LjkgMS40LTEuMy4xLTIuNy4xLTQuMS4xLTEuNyAwLTMuNCAwLTUuMi0uMSA2IDYgMTMuNiAxMC43IDI3LjUgMTAuOEg1NnoiLz48cGF0aCBmaWxsPSIjRDRFRUYxIiBkPSJNNDYuMSA4OS45Yy0uOS0xLjMtMS44LTIuOC0yLjUtNC4zLTIuNS43LTUuNSAxLjItOC45IDEuNCAyLjMgMS4yIDUuNyAyLjQgMTEuNCAyLjl6Ii8+PC9zdmc+",
          kubernetes:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjMzI2Y2U1IiBkPSJNNjMuNTU2IDEuOTEyYTguNTEgOC40NCAwIDAgMC0zLjI2LjgyNkwxNS43OTUgMjRhOC41MSA4LjQ0IDAgMCAwLTQuNjA0IDUuNzI1TC4yMTQgNzcuNDg1YTguNTEgOC40NCAwIDAgMCAxLjE1NSA2LjQ3IDguNTEgOC40NCAwIDAgMCAuNDg0LjY3MmwzMC44IDM4LjI5NmE4LjUxIDguNDQgMCAwIDAgNi42NTMgMy4xNzZsNDkuMzk0LS4wMTJhOC41MSA4LjQ0IDAgMCAwIDYuNjUzLTMuMTdsMzAuNzg5LTM4LjMwMWE4LjUxIDguNDQgMCAwIDAgMS42NDUtNy4xNDJsLTEwLjk5Ni00Ny43NmE4LjUxIDguNDQgMCAwIDAtNC42MDQtNS43MjZMNjcuNjgyIDIuNzM4YTguNTEgOC40NCAwIDAgMC00LjEyNi0uODI2eiIvPjxwYXRoIGZpbGw9IiNmZmYiIGQ9Ik02My45NzUgMTguMTQzdi4wMWMtMS40NzIuMDE0LTIuNjY0IDEuMzM2LTIuNjY0IDIuOTcyIDAgLjAyOC4wMDUuMDUyLjAwNS4wNzQtLjAwMi4yMjItLjAxMi40OS0uMDA1LjY4NC4wMzUuOTQ2LjI0IDEuNjY4LjM2NSAyLjUzNS4xNyAxLjQyLjIxNSAyLjU0Ny4yMjQgMy42ODdsLjAzNi0uMTY0YTQwLjkwOSA0MC45MDkgMCAwIDAtLjExOC0yLjM5NGMuMTM5IDEuMjI4LjI0IDIuMzY0LjE4NiAzLjM5Mi0uMDE1LS4zMjUtLjA2MS0uNjc3LS4wNjYtLjk4MmwtLjAzNi4xNjRjLjAwMy4zNDcuMDk2Ljc5LjA2OSAxLjEyMy0uMDYxLjI5LS4yOTEuNDk1LS40NjcuNzQybC0uMDI1LjEyMWMuMTczLS4yMjcuMzU0LS40NDQuNDYtLjY5OS0uMTM0LjQyMy0uNDIuNzk2LS43MDcgMS4wOTQuMDgtLjEyNC4xNDYtLjI2Mi4yNC0uMzg1bC4wMjYtLjEyYy0uMTQ1LjIwMy0uMjI3LjQ1Ny0uMzg1LjYxbC0uMDA2LjAwNi0uMDY0IDEuMTJhMzQuNzAyIDM0LjcwMiAwIDAgMC00Ljc5Ny43MzYgMzQuMjc5IDM0LjI3OSAwIDAgMC0xNy4zOTggOS45MzVjLS4yOTYtLjIwMi0uOC0uNTYtLjk1LS42NzJsLS4wMDUtLjAwNS0uMDEuMDAyYy0uNDc4LjA2NC0uOTUuMjA3LTEuNTctLjE1My0xLjE4Ny0uOC0yLjI3MS0xLjkwNy0zLjU4NC0zLjI0LS42MDEtLjYzNy0xLjAzNy0xLjI0Ni0xLjc1NC0xLjg2MS0uMTYzLS4xNDEtLjQxLS4zMy0uNTkyLS40NzNhMy4xOTMgMy4xOTMgMCAwIDAtMS44Ny0uNzA1Yy0uODI1LS4wMjgtMS42Mi4yOTQtMi4xNC45NDctLjkyNSAxLjE2LS42MjggMi45MzMuNjU4IDMuOTZsLjA0LjAyNmMuMTc0LjE0My4zOS4zMjYuNTUyLjQ0Ni43NjIuNTYxIDEuNDU3Ljg0OSAyLjIxIDEuMjkzIDEuNTk0Ljk4NCAyLjkxIDEuNzk4IDMuOTU2IDIuNzc5LjQwMi40MjcuNDc0IDEuMTkuNTMgMS41MjV2LjAwOGwuODQ3Ljc1NGMtNC41NjEgNi44NzQtNi42NzUgMTUuMzYtNS40MzIgMjQuMDA2bC0xLjEwMy4zMjQtLjAwNC4wMDZjLS4yOTUuMzgxLS43MTIuOTcyLTEuMTM1IDEuMTQ3LTEuMzY2LjQzLTIuOTA4LjU4OC00Ljc3Ljc4My0uODcyLjA3My0xLjYyNi4wMzEtMi41NTYuMjA3LS4yMDUuMDQtLjQ5LjExMi0uNzEzLjE2NGwtLjAyMy4wMDYtLjA0LjAxMWMtMS41OC4zODMtMi42IDEuODM3LTIuMjcgMy4yNzIuMzI3IDEuNDM1IDEuODczIDIuMzA2IDMuNDY0IDEuOTYzbC4wMzktLjAwNmguMDAyYy4wMi0uMDA1LjAzOC0uMDE1LjA1LS4wMTguMjItLjA0OC40OTYtLjEwMS42OS0uMTU0LjkxMy0uMjQ1IDEuNTc0LS42MDMgMi4zOTMtLjkxNiAxLjc2LS42MzIgMy4yMTgtMS4xNiA0LjYzNy0xLjM2NS41ODItLjA0NiAxLjIwNC4zNjIgMS41MTcuNTM3bC4wMDguMDA0IDEuMTUyLS4xOTdjMi42NzQgOC4yNzQgOC4yNjYgMTQuOTYgMTUuMzQ2IDE5LjE2MmwtLjQ4IDEuMTUyLjAwMy4wMWMuMTc0LjQ1LjM2NCAxLjA1Ny4yMzcgMS40OTItLjUxNiAxLjMzNi0xLjQgMi43NDktMi40MDggNC4zMjYtLjQ4OC43MjgtLjk5IDEuMjk1LTEuNDMgMi4xMzEtLjEwNy4yMDEtLjI0LjUwNy0uMzQyLjcxNy0uNjkgMS40NzUtLjE4NCAzLjE3NyAxLjE0MyAzLjgxNiAxLjMzNS42NDMgMi45OS0uMDM2IDMuNzA3LTEuNTEzbC4wMDctLjAwOHYtLjAxYy4xLS4yMDcuMjQyLS40NzguMzI5LS42NzQuMzc4LS44NjYuNTA1LTEuNjA3Ljc3LTIuNDQxaC0uMDAzYy43MDYtMS43NzMgMS4wOTQtMy42MjcgMi4wNTktNC43NzguMjYtLjMxLjY4OC0uNDMyIDEuMTM2LS41NTJsLjAxLS4wMDQuNi0xLjA4NGEzNC40MzYgMzQuNDM2IDAgMCAwIDI0LjU1Ni4wNjJjLjE3Mi4zMDMuNDc4Ljg2NS41NjMgMS4wMWwuMDA0LjAwNi4wMDguMDA0Yy40NTguMTQ5Ljk0OC4yMjMgMS4zNS44MTYuNzIyIDEuMjM3IDEuMjE4IDIuNzAzIDEuODIyIDQuNDc1LjI2NS44MzIuMzk3IDEuNTc1Ljc3NSAyLjQ0MS4wODcuMi4yMy40NzUuMzMuNjg0LjcxNSAxLjQ4MiAyLjM3NSAyLjE2MyAzLjcxMyAxLjUyIDEuMzI2LS42NCAxLjgzMi0yLjM0IDEuMTQzLTMuODE1LS4xMDItLjIxLS4yNDMtLjUxOC0uMzQ4LS43MTktLjQ0MS0uODM2LS45NDMtMS4zOTctMS40My0yLjEyNS0xLjAxLTEuNTc3LTEuODQzLTIuODg1LTIuMzYtNC4yMjItLjIxMy0uNjg1LjAzNi0xLjEwNC4yMDYtMS41NTVsLjAwNi0uMDE0LS4wMS0uMDFhLjgzNC44MzQgMCAwIDEtLjA5LS4xNjggNi4yMyA2LjIzIDAgMCAxLS4xMi0uMjljLS4wOC0uMjEtLjE2LS40NDItLjIyNC0uNTk2IDcuMzU4LTQuMzUgMTIuNzg2LTExLjI4NSAxNS4zNC0xOS4yOTUuMzQ3LjA1NC45My4xNTUgMS4xMi4xOTNsLjAxLjAwMi4wMDktLjAwNGMuNDAyLS4yNjUuNzYtLjYwNiAxLjQ3NS0uNTQ5IDEuNDE5LjIwNSAyLjg3Ni43MzQgNC42MzggMS4zNjYuODE3LjMxMiAxLjQ3OS42NzcgMi4zOTMuOTIxLjE5NC4wNTIuNDcuMTAxLjY5LjE0OS4wMTIuMDAzLjAyOS4wMTIuMDUuMDE3aC4wMDJsLjA0LjAwNGMxLjU5LjM0MSAzLjEzNy0uNTI4IDMuNDY0LTEuOTYzLjMyNy0xLjQzNS0uNjkxLTIuODg4LTIuMjcyLTMuMjY5LS4yMjctLjA1Mi0uNTUxLS4xNDEtLjc3NS0uMTg0LS45My0uMTc2LTEuNjgzLS4xMzItMi41NTctLjIwNS0xLjg2LS4xOTUtMy40MDItLjM1My00Ljc3LS43ODMtLjU0Ny0uMjEzLS45NDItLjg3Mi0xLjEzOC0xLjE0OGwtLjAwNi0uMDA2LTEuMDY2LS4zMWEzNC40MiAzNC40MiAwIDAgMC0uNTYtMTIuNDI1IDM0LjQ5NyAzNC40OTcgMCAwIDAtNC45ODMtMTEuNTI1Yy4yNzgtLjI1Mi43ODUtLjcwMS45MzItLjgzNmwuMDA3LS4wMDZ2LS4wMWMuMDQ0LS40OC4wMDYtLjk3LjQ5NS0xLjQ5NCAxLjA0NS0uOTggMi4zNjQtMS43OTcgMy45NTctMi43NzkuNzU0LS40NDQgMS40NTQtLjczMSAyLjIxNC0xLjI5My4xNzQtLjEyOC40MDgtLjMyOC41ODgtLjQ3MyAxLjI4Ni0xLjAyNiAxLjU4NC0yLjc5OC42NTgtMy45NTktLjkyNS0xLjE2LTIuNzE4LTEuMjY3LTQuMDAzLS4yNDItLjE4Mi4xNDUtLjQzLjMzMi0uNTk0LjQ3My0uNzE3LjYxOC0xLjE2IDEuMjI2LTEuNzYgMS44NjMtMS4zMTMgMS4zMzUtMi4zOTggMi40NDYtMy41ODYgMy4yNDYtLjUwNy4yOTQtMS4yNTguMTkzLTEuNjAzLjE3MmgtLjAwOGwtMS4wMDQuNzE5Yy01Ljc3NS02LjA0OC0xMy42My05LjkxNi0yMi4wOS0xMC42NzJhNjMuNTQzIDYzLjU0MyAwIDAgMS0uMDY0LTEuMTc0di0uMDA4bC0uMDA2LS4wMDZjLS4zNS0uMzMzLS43Ni0uNjEtLjg2NC0xLjMxOHYtLjAwMmMtLjExNS0xLjQyOC4wNzctMi45NjcuMy00LjgyNC4xMjUtLjg2Ny4zMzItMS41OS4zNjYtMi41MzUuMDA5LS4yMTYtLjAwNS0uNTI3LS4wMDUtLjc1OCAwLTEuNjQ1LTEuMjAzLTIuOTgyLTIuNjg4LTIuOTgyem0tMy41MTQgMTMuN2EzNC42NjMgMzQuNjYzIDAgMCAwLTMuNTkuNTUyIDM0LjYxOCAzNC42MTggMCAwIDEgMy41OS0uNTUxem0tNC43ODEuODIzYTM0LjI2MiAzNC4yNjIgMCAwIDAtMy43MTEgMS4xMzMgMzQuMjA4IDM0LjIwOCAwIDAgMSAzLjcxLTEuMTMzem0tNC44MjUgMS41NjRhMzQuMjYyIDM0LjI2MiAwIDAgMC0zLjQ5NiAxLjY2NiAzNC4yMTYgMzQuMjE2IDAgMCAxIDMuNDk2LTEuNjY2ek0yOC44IDM1LjM3N2MuMTQyLjAyLjI4LjA0OC40MTguMDg2YTMuMTY4IDMuMTY4IDAgMCAwLS40MTgtLjA4NnptLjk0My4yODNjLjEzMi4wNjQuMjU5LjEzNy4zOC4yMTlhMy4xNjggMy4xNjggMCAwIDAtLjM4LS4yMTl6bTE2LjU0OS44NDhhMzQuMjYyIDM0LjI2MiAwIDAgMC0zLjE3NiAyLjE0IDM0LjIyOCAzNC4yMjggMCAwIDEgMy4xNzYtMi4xNHptMTQuMzQ2IDIuMzQ0LS43ODcgMTMuOTMtLjA1Ny4wMjktLjAwMi4wMTNjLS4wMDIuMDUtLjAxNC4wOTUtLjAyLjE0M2EyLjM0OCAyLjM0OCAwIDAgMS0uMjYzLjg1N2MtLjAzOC4wNy0uMDc2LjE0MS0uMTIxLjIwN2EyLjM0OCAyLjM0OCAwIDAgMS0uNjkuNjYyYy0uMDcuMDQ1LS4xNDcuMDgtLjIyMi4xMThhMi4zNDggMi4zNDggMCAwIDEtLjg3My4yMjZjLS4wNDUuMDAzLS4wODguMDE0LS4xMzMuMDE0LS4wNSAwLS4wOTQtLjAyMi0uMTQzLS4wMjZhMi4zMzQgMi4zMzQgMCAwIDEtLjk0My0uMzA0Yy0uMDQ1LS4wMjYtLjA5NC0uMDQxLS4xMzctLjA2OWwtLjAwNi4wMjIuMDA0LS4wMjJjLS4wNDQtLjAyNy0uMTAyLS4wMTYtLjE0NC0uMDQ3bC0uMDEyLS4wMS0uMDIyLjAxNC0xMS40MjEtOC4wOTdjLjA5My0uMDkxLjE5Mi0uMTc0LjI4Ny0uMjY0YTI3LjQzOCAyNy40MzggMCAwIDEgMy4yMy0yLjYzNWMuMjM3LS4xNjUuNDczLS4zMzIuNzE1LS40OWEyNy40MzggMjcuNDM4IDAgMCAxIDMuODE2LTIuMDc4Yy4yNC0uMTA3LjQ4Ny0uMjA0LjczLS4zMDVhMjcuNDM4IDI3LjQzOCAwIDAgMSA0LjA0NC0xLjMxMmMuMTItLjAzLjIzOC0uMDY3LjM2LS4wOTQuNTc2LS4xMyAxLjE2Mi0uMjA2IDEuNzQ1LS4yOTlsLjAwNi0uMDI1YTI4LjA3NiAyOC4wNzYgMCAwIDEgLjAwNCAwbC0uMDA2LjAyNWMuMzU1LS4wNTYuNzA0LS4xNCAxLjA2LS4xODN6bTYuNzI2LjAwMmMuMTk3LjAyNC4zOS4wNjguNTg2LjA5N2EyNy42NjggMjcuNjY4IDAgMCAxIDMuMTYuNjU2Yy40MTIuMTExLjgyLjIzIDEuMjI1LjM2YTI3LjY2OCAyNy42NjggMCAwIDEgMy4wMzMgMS4xNjhjLjM3NS4xNy43NDUuMzQ4IDEuMTEyLjUzNWEyNy42NjggMjcuNjY4IDAgMCAxIDIuODMgMS42NjJjLjM0NC4yMy42OC40NyAxLjAxNS43MTdhMjcuNjY4IDI3LjY2OCAwIDAgMSAyLjQ5NiAyLjA3NGMuMTQ0LjEzNC4yOTcuMjU3LjQzOC4zOTVsLTExLjM0NiA4LjA0NC0uMDQtLjAxNS0uMDEuMDA4Yy0uMDQ1LjAzMi0uMDk0LjA0NS0uMTQuMDc0YTIuMzUgMi4zNSAwIDAgMS0uODgyLjMzNGMtLjA3Ny4wMTItLjE1My4wMy0uMjMuMDMzYTIuMzUgMi4zNSAwIDAgMS0uOTktLjE3NiAyLjM0IDIuMzQgMCAwIDEtLjI2NS0uMTI3IDIuMzUgMi4zNSAwIDAgMS0uNzQ2LS42NWMtLjA1LS4wNjktLjA4OC0uMTQ2LS4xMy0uMjJhMi4zNSAyLjM1IDAgMCAxLS4yODgtLjg4N2MtLjAwNi0uMDU1LS4wMjYtLjEwMy0uMDMtLjE1OXYtLjAxMWwtLjAxMS0uMDA2em0tMjUuMjM4LjU3NmEzNC4yNjIgMzQuMjYyIDAgMCAwLTIuODEgMi41NzYgMzQuMjI4IDM0LjIyOCAwIDAgMSAyLjgxLTIuNTc2em01MC45MTYgOC4xNGEzNC40ODMgMzQuNDgzIDAgMCAxIDEuNTIyIDIuNTk0IDM0LjQ3OCAzNC40NzggMCAwIDAtMS41MjItMi41OTR6bTEuOTk0IDMuNTA4Yy40ODguOTkzLjkyNyAyLjAxIDEuMzE3IDMuMDQ1YTM0LjQ3OCAzNC40NzggMCAwIDAtMS4zMTctMy4wNDV6bS01NC41NzYuNjkgMTAuNDMgOS4zMjgtLjAxMi4wNTYuMDEuMDA4Yy45NC44MTcgMS4wNyAyLjIzLjI5MyAzLjIwMy0uMDI4LjAzNS0uMDY4LjA1Ny0uMDk4LjA5YTIuMzQ4IDIuMzQ4IDAgMCAxLS45ODYuNjVjLS4wNDMuMDE1LS4wNzguMDQzLS4xMjEuMDU1bC0uMDE0LjAwMi0uMDEyLjA0Ny0xMy4zNjcgMy44NmMtLjAyLS4xODUtLjAyLS4zNy0uMDM3LS41NTVhMjcuNDMyIDI3LjQzMiAwIDAgMS0uMDkyLTMuMzQ0Yy4wMTMtLjM4Ny4wMzMtLjc3My4wNjMtMS4xNThhMjcuNDMyIDI3LjQzMiAwIDAgMSAuNDU3LTMuMzA3Yy4wOC0uNDA3LjE3My0uODEyLjI3My0xLjIxNWEyNy40MzIgMjcuNDMyIDAgMCAxIC45OS0zLjE2MmMuMTQtLjM3LjI5LS43MzQuNDQ4LTEuMDk3YTI3LjQzMiAyNy40MzIgMCAwIDEgMS41MS0yLjk4N2MuMDktLjE1Ni4xNy0uMzIuMjY1LS40NzR6bTQ3LjAwMi4wMDdjLjA5Ny4xNTguMTc2LjMyNC4yNy40ODNhMjcuNzc0IDI3Ljc3NCAwIDAgMSAxLjUzIDMuMDFjLjE1LjM0Ni4yOTguNjk0LjQzNCAxLjA0NmEyNy43NzQgMjcuNzc0IDAgMCAxIDEuMDQgMy4yODhjLjA0NS4xNzUuMTA0LjM0Ni4xNDQuNTIzLjY5IDMuMDAyLjg2IDUuOTk5LjU3OCA4Ljg5NmwtMTMuNDM0LTMuODctLjAxMS0uMDU3LS4wMTQtLjAwNGMtLjA0NS0uMDEyLS4wODQtLjAzNC0uMTI3LS4wNDlhMi4zNSAyLjM1IDAgMCAxLS43OS0uNDU1Yy0uMDU4LS4wNTItLjExNi0uMTAzLS4xNy0uMTZhMi4zNSAyLjM1IDAgMCAxLS40OTEtLjgyNGMtLjAyNy0uMDc4LS4wNDQtLjE1OC0uMDYzLS4yMzlhMi4zNSAyLjM1IDAgMCAxLS4wMy0uODkyYy4wMDktLjA0OS4wMS0uMDk2LjAyLS4xNDUuMDEtLjA0NS4wMzgtLjA4NC4wNS0uMTI5YTIuMzI5IDIuMzI5IDAgMCAxIC41OTktLjk5NmMuMDM0LS4wMzMuMDU0LS4wNzYuMDktLjEwN2wuMDEtLjAxLS4wMDYtLjAzIDEwLjM3LTkuMjc5em05LjIyOCAzLjMwNWMuMzMyLjk2NS42MTkgMS45NDUuODY0IDIuOTM4YTM0LjQ3OCAzNC40NzggMCAwIDAtLjg2NC0yLjkzOHptLTM0LjgyNCA2Ljc1Mmg0LjI2MmwyLjY1IDMuMzE0LS45NSA0LjEzMy0zLjgzIDEuODQtMy44MzctMS44NDgtLjk1My00LjEzMnptMTMuNzI3IDExLjM5NWMuMTgtLjAxLjM1Ny4wMDguNTMzLjA0bC4wMTQuMDAzLjAyMy0uMDMgMTMuODI4IDIuMzM4Yy0uMDY0LjE4LS4xNDcuMzUxLS4yMTUuNTNhMjcuNDY2IDI3LjQ2NiAwIDAgMS0xLjM2IDMuMDExYy0uMTkuMzYzLS4zODYuNzIxLS41OTMgMS4wNzRhMjcuNDY2IDI3LjQ2NiAwIDAgMS0xLjg1MyAyLjc2OGMtLjI0My4zMi0uNDkyLjYzMy0uNzQ4Ljk0MWEyNy40NjYgMjcuNDY2IDAgMCAxLTIuMjkgMi40MzJjLS4yOS4yNzQtLjU4OC41NC0uODkyLjhhMjcuNDY2IDI3LjQ2NiAwIDAgMS0yLjY0IDIuMDEyYy0uMTYuMTA3LS4zMS4yMjUtLjQ3MS4zMjlsLTUuMzY1LTEyLjk2Ny4wMTUtLjAyMi0uMDA0LS4wMTFjLS4wMi0uMDQ1LS4wMjYtLjA5Mi0uMDQzLS4xMzdhMi4zNTEgMi4zNTEgMCAwIDEtLjEzNS0uODg5Yy4wMDQtLjA4MS4wMDYtLjE2Mi4wMTgtLjI0MmEyLjM1MSAyLjM1MSAwIDAgMSAuMzM0LS44OWMuMDQ1LS4wNzIuMDk4LS4xMzcuMTUtLjIwNGEyLjM1MSAyLjM1MSAwIDAgMSAuNjgtLjU3OGMuMDQzLS4wMjQuMDc5LS4wNTUuMTIzLS4wNzYuMjg5LS4xMzkuNTktLjIxOC44OS0uMjMyem0tMjMuMzEuMDU2LjAxMy4wMDJjLjAzIDAgLjA2LjAwOC4wOTIuMDFhMi4zNDkgMi4zNDkgMCAwIDEgMS4yMjYuNDQ1Yy4wNy4wNS4xMzMuMTAxLjE5Ni4xNThhMi4zNDkgMi4zNDkgMCAwIDEgLjY4OSAxLjEwNmMuMDA4LjAzLjAyMi4wNTkuMDMuMDkuMTEuNDc5LjA2NS45OC0uMTMgMS40MzFsLS4wMDUuMDEyLjA0LjA1LTUuMzEgMTIuODM3Yy0uMTU1LS4xLS4zLS4yMTItLjQ1MS0uMzE1YTI3LjU4IDI3LjU4IDAgMCAxLTIuNjQtMi4wMTEgMjcuNTA4IDI3LjUwOCAwIDAgMS0uODkxLS44MDMgMjcuNTggMjcuNTggMCAwIDEtMi4yNzItMi40MDhjLS4yNi0uMzEyLS41MTMtLjYyOS0uNzYtLjk1MWEyNy41OCAyNy41OCAwIDAgMS0xLjgyLTIuNzA0IDI3LjI5NCAyNy4yOTQgMCAwIDEtLjYyNy0xLjEyMyAyNy41OCAyNy41OCAwIDAgMS0xLjM0Ni0yLjk0N2MtLjA3LS4xODEtLjE1NC0uMzU2LS4yMi0uNTM5bDEzLjcwNy0yLjMyNi4wMjMuMDMuMDE0LS4wMDVjLjE0Ny0uMDI3LjI5NC0uMDQuNDQzLS4wMzl6bTIuMzA0IDEuOTk0YTIuMzI2IDIuMzI2IDAgMCAxIC4wMi4zNDQgMi4yODYgMi4yODYgMCAwIDAtLjAyLS4zNDR6bS0uMDA4LjcwM2EyLjMyNiAyLjMyNiAwIDAgMS0uMS40Yy4wNDYtLjEzLjA3Ny0uMjY0LjEtLjR6bTkuMzM0IDIuOTQ0Yy4wNTgtLjAwMi4xMTQuMDEzLjE3Mi4wMTVhMi4zMiAyLjMyIDAgMCAxIC43NTIuMTU5Yy4wNTQuMDIxLjExMi4wMy4xNjQuMDU2di4wMDJhMi4zMSAyLjMxIDAgMCAxIDEuMDQzLjk5bC4wMDYuMDEyaC4wNTNsNi43NTcgMTIuMjEzYy0uMjc2LjA5Mi0uNTU3LjE3My0uODM2LjI1NmEyOC4wNTYgMjguMDU2IDAgMCAxLS45OTYuMjc3Yy0uMjgzLjA3NC0uNTY0LjE1LS44NS4yMTUtLjEyNC4wMjktLjI1LjA0Ni0uMzc2LjA3MmEyNy41NDIgMjcuNTQyIDAgMCAxLTQuMTguNTYxYy0uMjguMDE2LS41NTguMDM1LS44MzguMDQzYTI3LjU0MiAyNy41NDIgMCAwIDEtNC4zMi0uMjIzYy0uMjgtLjAzNi0uNTYtLjA4NS0uODM4LS4xM2EyNy41NDIgMjcuNTQyIDAgMCAxLTQuMDU1LS45NzVjLS4xMjctLjA0MS0uMjU3LS4wNzItLjM4NC0uMTE1bDYuNzQyLTEyLjE4OGguMDFsLjAwNy0uMDEyYy4wMjYtLjA0OC4wNjUtLjA4NS4wOTQtLjEzYTIuMzUxIDIuMzUxIDAgMCAxIC42MDYtLjY0N2MuMDgzLS4wNi4xNjgtLjExNS4yNi0uMTY0YTIuMzUxIDIuMzUxIDAgMCAxIC44NS0uMjYyYy4wNTQtLjAwNS4xMDMtLjAyMy4xNTctLjAyNXpNNTIuMjk3IDk4LjY5YTM0LjQxMyAzNC40MTMgMCAwIDAgMy43NTggMS4xMzcgMzQuMzUyIDM0LjM1MiAwIDAgMS0zLjc1OC0xLjEzN3ptMjMuMzg1LjA5Yy0xLjA3LjM4MS0yLjE1Ni43MDktMy4yNTguOTgzYTM0LjU2IDM0LjU2IDAgMCAwIDMuMjU4LS45ODN6bS00LjU3NSAxLjI4MWEzNC4zOTkgMzQuMzk5IDAgMCAxLTMuNzE4LjU2MyAzNC40MTMgMzQuNDEzIDAgMCAwIDMuNzE4LS41NjN6bS0xMy45MzcuMDE2YTM0LjQxMyAzNC40MTMgMCAwIDAgMy44OTguNTcyIDM0LjM1OCAzNC4zNTggMCAwIDEtMy44OTgtLjU3MnptOC45MS42NDlhMzQuMzYgMzQuMzYgMCAwIDEtMy44NTEuMDA1IDM0LjQxMyAzNC40MTMgMCAwIDAgMy44NS0uMDA1eiIvPjwvc3ZnPgo=",
          python:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48bGluZWFyR3JhZGllbnQgaWQ9InB5dGhvbi1vcmlnaW5hbC1hIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSIgeDE9IjcwLjI1MiIgeTE9IjEyMzcuNDc2IiB4Mj0iMTcwLjY1OSIgeTI9IjExNTEuMDg5IiBncmFkaWVudFRyYW5zZm9ybT0ibWF0cml4KC41NjMgMCAwIC0uNTY4IC0yOS4yMTUgNzA3LjgxNykiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzVBOUZENCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzMwNjk5OCIvPjwvbGluZWFyR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJweXRob24tb3JpZ2luYWwtYiIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiIHgxPSIyMDkuNDc0IiB5MT0iMTA5OC44MTEiIHgyPSIxNzMuNjIiIHkyPSIxMTQ5LjUzNyIgZ3JhZGllbnRUcmFuc2Zvcm09Im1hdHJpeCguNTYzIDAgMCAtLjU2OCAtMjkuMjE1IDcwNy44MTcpIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNGRkQ0M0IiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNGRkU4NzMiLz48L2xpbmVhckdyYWRpZW50PjxwYXRoIGZpbGw9InVybCgjcHl0aG9uLW9yaWdpbmFsLWEpIiBkPSJNNjMuMzkxIDEuOTg4Yy00LjIyMi4wMi04LjI1Mi4zNzktMTEuOCAxLjAwNy0xMC40NSAxLjg0Ni0xMi4zNDYgNS43MS0xMi4zNDYgMTIuODM3djkuNDExaDI0LjY5M3YzLjEzN0gyOS45NzdjLTcuMTc2IDAtMTMuNDYgNC4zMTMtMTUuNDI2IDEyLjUyMS0yLjI2OCA5LjQwNS0yLjM2OCAxNS4yNzUgMCAyNS4wOTYgMS43NTUgNy4zMTEgNS45NDcgMTIuNTE5IDEzLjEyNCAxMi41MTloOC40OTFWNjcuMjM0YzAtOC4xNTEgNy4wNTEtMTUuMzQgMTUuNDI2LTE1LjM0aDI0LjY2NWM2Ljg2NiAwIDEyLjM0Ni01LjY1NCAxMi4zNDYtMTIuNTQ4VjE1LjgzM2MwLTYuNjkzLTUuNjQ2LTExLjcyLTEyLjM0Ni0xMi44MzctNC4yNDQtLjcwNi04LjY0NS0xLjAyNy0xMi44NjYtMS4wMDh6TTUwLjAzNyA5LjU1N2MyLjU1IDAgNC42MzQgMi4xMTcgNC42MzQgNC43MjEgMCAyLjU5My0yLjA4MyA0LjY5LTQuNjM0IDQuNjktMi41NiAwLTQuNjMzLTIuMDk3LTQuNjMzLTQuNjktLjAwMS0yLjYwNCAyLjA3My00LjcyMSA0LjYzMy00LjcyMXoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMTAuMjYpIi8+PHBhdGggZmlsbD0idXJsKCNweXRob24tb3JpZ2luYWwtYikiIGQ9Ik05MS42ODIgMjguMzh2MTAuOTY2YzAgOC41LTcuMjA4IDE1LjY1NS0xNS40MjYgMTUuNjU1SDUxLjU5MWMtNi43NTYgMC0xMi4zNDYgNS43ODMtMTIuMzQ2IDEyLjU0OXYyMy41MTVjMCA2LjY5MSA1LjgxOCAxMC42MjggMTIuMzQ2IDEyLjU0NyA3LjgxNiAyLjI5NyAxNS4zMTIgMi43MTMgMjQuNjY1IDAgNi4yMTYtMS44MDEgMTIuMzQ2LTUuNDIzIDEyLjM0Ni0xMi41NDd2LTkuNDEySDYzLjkzOHYtMy4xMzhoMzcuMDEyYzcuMTc2IDAgOS44NTItNS4wMDUgMTIuMzQ4LTEyLjUxOSAyLjU3OC03LjczNSAyLjQ2Ny0xNS4xNzQgMC0yNS4wOTYtMS43NzQtNy4xNDUtNS4xNjEtMTIuNTIxLTEyLjM0OC0xMi41MjFoLTkuMjY4ek03Ny44MDkgODcuOTI3YzIuNTYxIDAgNC42MzQgMi4wOTcgNC42MzQgNC42OTIgMCAyLjYwMi0yLjA3NCA0LjcxOS00LjYzNCA0LjcxOS0yLjU1IDAtNC42MzMtMi4xMTctNC42MzMtNC43MTkgMC0yLjU5NSAyLjA4My00LjY5MiA0LjYzMy00LjY5MnoiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDAgMTAuMjYpIi8+PHJhZGlhbEdyYWRpZW50IGlkPSJweXRob24tb3JpZ2luYWwtYyIgY3g9IjE4MjUuNjc4IiBjeT0iNDQ0LjQ1IiByPSIyNi43NDMiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoMCAtLjI0IC0xLjA1NSAwIDUzMi45NzkgNTU3LjU3NikiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNCOEI4QjgiIHN0b3Atb3BhY2l0eT0iLjQ5OCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzdGN0Y3RiIgc3RvcC1vcGFjaXR5PSIwIi8+PC9yYWRpYWxHcmFkaWVudD48cGF0aCBvcGFjaXR5PSIuNDQ0IiBmaWxsPSJ1cmwoI3B5dGhvbi1vcmlnaW5hbC1jKSIgZD0iTTk3LjMwOSAxMTkuNTk3YzAgMy41NDMtMTQuODE2IDYuNDE2LTMzLjA5MSA2LjQxNi0xOC4yNzYgMC0zMy4wOTItMi44NzMtMzMuMDkyLTYuNDE2IDAtMy41NDQgMTQuODE1LTYuNDE3IDMzLjA5Mi02LjQxNyAxOC4yNzUgMCAzMy4wOTEgMi44NzIgMzMuMDkxIDYuNDE3eiIvPjwvc3ZnPgo=",
          go: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTI4IDEyOCI+PGRlZnM+PHBhdGggaWQ9ImdvLW9yaWdpbmFsLWEiIGQ9Ik0xOC44IDFoOTAuNXYxMjZIMTguOHoiLz48L2RlZnM+PGNsaXBQYXRoIGlkPSJnby1vcmlnaW5hbC1iIj48dXNlIHhsaW5rOmhyZWY9IiNnby1vcmlnaW5hbC1hIiBvdmVyZmxvdz0idmlzaWJsZSIvPjwvY2xpcFBhdGg+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNGNkQyQTIiIGQ9Ik0yMS4xIDY4LjdjLjIgMy41IDMuNyAxLjkgNS4zLjggMS41LTEuMSAyLS4yIDIuMS0yLjMuMS0xLjQuMi0yLjcuMi00LjEtMi4zLS4yLTQuOC4zLTYuNyAxLjctLjkuNy0yLjggMy0uOSAzLjkiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGQ9Ik0yMyA3MS4yYy0uNyAwLTItLjMtMi4yLTIuMy0uNi0uNC0uOC0uOS0uOC0xLjItLjEtMS4yIDEuMi0yLjYgMS45LTMuMSAxLjYtMS4yIDMuNy0xLjggNS45LTEuOGgxLjN2LjNjLjEgMS4xIDAgMi4yLS4xIDMuMiAwIC4zIDAgLjYtLjEuOS0uMSAxLjUtLjQgMS43LTEuMSAyLS4zLjEtLjYuMi0xLjEuNi0uNS4zLTIuMiAxLjQtMy43IDEuNHptNC44LTcuOGMtMi4xIDAtNCAuNi01LjUgMS43LS43LjUtMS43IDEuNy0xLjYgMi41IDAgLjMuMi42LjYuOGwuMi4xdi4yYy4xIDEuNi45IDEuOCAxLjUgMS44IDEgMCAyLjQtLjcgMy4zLTEuMy42LS40IDEtLjUgMS4zLS42LjUtLjIuNi0uMi43LTEuNCAwLS4zIDAtLjYuMS0uOS4xLS45LjEtMS45LjEtMi44LS4zLS4xLS41LS4xLS43LS4xeiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNDNkIxOTgiIGQ9Ik0yMS4xIDY4LjdjLjUtLjIgMS4xLS4zIDEuNC0uOCIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZD0iTTIxLjEgNjljLS4xIDAtLjMtLjEtLjMtLjItLjEtLjIgMC0uNC4yLS40LjEgMCAuMi0uMS4yLS4xLjQtLjIuOC0uMyAxLS42LjEtLjEuMy0uMi41LS4xLjEuMS4yLjMuMS41LS40LjUtLjkuNy0xLjMuOGwtLjIuMWgtLjJ6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iIzZBRDdFNSIgZD0iTTI5LjMgMjYuNGMtMTMuNi0zLjgtMy41LTIxLjEgNy40LTE0bC03LjQgMTR6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBkPSJNMjkuNSAyNi44bC0uMy0uMWMtNy0yLTYuOS03LTYuNy04LjUuNS0zLjggNC4xLTcuOCA4LjktNy44IDEuOSAwIDMuNy42IDUuNSAxLjhsLjMuMi03LjcgMTQuNHptMS45LTE1LjdjLTQuNSAwLTcuOCAzLjctOC4zIDcuMi0uNSAzLjYgMS43IDYuNCA2IDcuN2w3LjEtMTMuNWMtMS41LS45LTMuMS0xLjQtNC44LTEuNHoiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjNkFEN0U1IiBkPSJNODkuNiAxMS4xYzEwLjctNy41IDIwLjUgOS41IDggMTMuOGwtOC0xMy44eiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZD0iTTk3LjUgMjUuM0w4OS4yIDExbC4zLS4yYzEuOS0xLjMgMy44LTIgNS43LTIgNC42IDAgNy45IDMuOCA4LjYgNy41LjMgMS41LjYgNi42LTYgOC44bC0uMy4yem0tNy40LTE0bDcuNyAxMy4zYzMuOS0xLjQgNS45LTQuNCA1LjMtOC0uNi0zLjQtMy43LTYuOS03LjktNi45LTEuNy0uMS0zLjQuNC01LjEgMS42eiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNGNkQyQTIiIGQ9Ik05MiAxMTIuM2MyLjcgMS43IDcuNyA2LjggMy42IDkuMy0zLjkgMy42LTYuMS00LTkuNi01IDEuNS0yIDMuNC0zLjkgNi00LjMiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGQ9Ik05My41IDEyMi45Yy0xLjYgMC0zLTEuNi00LjItMy4xLTEuMS0xLjItMi4yLTIuNS0zLjQtMi45bC0uNS0uMS4zLS40YzEuMi0xLjcgMy4yLTMuOSA2LjItNC40aC4xbC4xLjFjMS43IDEuMSA1LjQgNC4yIDUuMyA3LjEgMCAxLjEtLjYgMi0xLjcgMi43LS43LjctMS40IDEtMi4yIDF6bS03LTYuNWMxLjIuNSAyLjIgMS44IDMuMiAyLjkgMS4yIDEuNSAyLjQgMi44IDMuNyAyLjguNiAwIDEuMi0uMyAxLjgtLjloLjFjLjktLjYgMS40LTEuMyAxLjQtMi4yIDAtMi4zLTIuOS01LjItNC45LTYuNS0xLjguNS0zLjYgMS43LTUuMyAzLjl6bTkuMSA1LjVjLS4xIDAtLjItLjEtLjMtLjItLjItLjQtLjQtLjktLjUtMS4zLS4zLS44LS42LTEuNi0xLjItMi4yLS4xLS4xLS4xLS4zIDAtLjUuMS0uMS4zLS4xLjUgMCAuNy43IDEuMSAxLjYgMS40IDIuNWwuNSAxLjJjLjEuMiAwIC40LS4xLjVoLS4zeiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNGNkQyQTIiIGQ9Ik00My4yIDExOC4xYy0zLjIuNS01IDMuNC03LjcgNC45LTIuNSAxLjUtMy41LS41LTMuNy0uOS0uNC0uMi0uNC4yLTEtLjQtMi4zLTMuNyAyLjQtNi40IDQuOS04LjIgMy41LS44IDUuNyAyLjIgNy41IDQuNiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZD0iTTMzLjggMTIzLjhjLTEuMyAwLTItMS4xLTIuMi0xLjVoLS4xYy0uMyAwLS41LS4xLS45LS41di0uMWMtMi4yLTMuNSAxLjYtNi4yIDQuMS04bC45LS42aC4yYy40LS4xLjctLjEgMS4xLS4xIDMgMCA0LjkgMi42IDYuNSA0LjdsLjUuNy0uNi4xYy0xLjkuMy0zLjMgMS41LTQuNyAyLjctLjkuOC0xLjggMS41LTIuOCAyLjEtLjguMy0xLjQuNS0yIC41em0tMi4yLTIuMWMuMSAwIC4yIDAgLjQuMWguMWwuMS4xYy4yLjMuNyAxLjIgMS43IDEuMi41IDAgMS0uMiAxLjUtLjUgMS0uNSAxLjktMS4zIDIuNy0yIDEuMy0xLjEgMi43LTIuMyA0LjUtMi44LTEuNS0yLTMuMy00LjItNS44LTQuMi0uMyAwLS42IDAtLjkuMWwtLjguNmMtMi42IDEuOC01LjggNC4xLTMuOSA3LjEuMS4yLjIuMy40LjN6bS4yLjdjLS4yIDAtLjQtLjItLjMtLjQuMS0xIC42LTEuNyAxLjEtMi41LjMtLjQuNS0uOC43LTEuMi4xLS4yLjMtLjIuNC0uMi4yLjEuMi4zLjIuNC0uMi41LS41LjktLjggMS4zLS41LjctLjkgMS4zLTEgMi4xIDAgLjQtLjEuNS0uMy41eiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0yOS45IDIxLjdjLTEuOC0uOS0zLjEtMi4yLTItNC4zIDEtMS45IDIuOS0xLjcgNC43LS44bC0yLjcgNS4xem02NC45LTEuOGMxLjgtLjkgMy4xLTIuMiAyLTQuMy0xLTEuOS0yLjktMS43LTQuNy0uOGwyLjcgNS4xeiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZmlsbC1ydWxlPSJldmVub2RkIiBjbGlwLXJ1bGU9ImV2ZW5vZGQiIGZpbGw9IiNGNkQyQTIiIGQ9Ik0xMDcuMSA2OC4yYy0uMiAzLjUtMy43IDEuOS01LjMuOC0xLjUtMS4xLTItLjItMi4xLTIuMy0uMS0xLjQtLjItMi43LS4yLTQuMSAyLjMtLjIgNC44LjMgNi43IDEuNyAxIC44IDIuOCAzIC45IDMuOSIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZD0iTTEwNS4zIDcwLjdjLTEuNSAwLTMuMi0xLjEtMy43LTEuNC0uNS0uMy0uOC0uNS0xLjEtLjYtLjgtLjMtMS0uNS0xLjEtMiAwLS4zIDAtLjYtLjEtLjktLjEtMS0uMi0yLjEtLjEtMy4ydi0uM2gxLjNjMi4yIDAgNC4zLjYgNS45IDEuOC43LjUgMiAxLjkgMS45IDMuMSAwIC40LS4yLjktLjggMS4yLS4yIDItMS41IDIuMy0yLjIgMi4zek05OS44IDYzYzAgLjkgMCAxLjkuMSAyLjggMCAuMyAwIC42LjEuOS4xIDEuMi4yIDEuMi43IDEuNC4zLjEuNy4zIDEuMy42LjkuNiAyLjMgMS4zIDMuMyAxLjMuNiAwIDEuNC0uMiAxLjUtMS44VjY4bC4yLS4xYy40LS4yLjYtLjQuNi0uOC4xLS44LS45LTItMS42LTIuNS0xLjUtMS4xLTMuNS0xLjctNS41LTEuNy0uMi4xLS40LjEtLjcuMXoiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjQzZCMTk4IiBkPSJNMTA3LjEgNjguMmMtLjUtLjItMS4xLS4zLTEuNC0uOCIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZD0iTTEwNy4xIDY4LjZoLS4xbC0uMi0uMWMtLjUtLjItMS0uMy0xLjMtLjgtLjEtLjEtLjEtLjQuMS0uNS4xLS4xLjQtLjEuNS4xLjIuMy42LjQgMSAuNi4xIDAgLjIuMS4yLjEuMi4xLjMuMy4yLjQtLjEuMS0uMy4yLS40LjJ6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iIzZBRDdFNSIgZD0iTTYyLjggNGMxMy42IDAgMjYuMyAxLjkgMzMgMTUgNiAxNC42IDMuOCAzMC40IDQuOCA0NS45LjggMTMuMyAyLjUgMjguNi0zLjYgNDAuOS02LjUgMTIuOS0yMi43IDE2LjItMzYgMTUuNy0xMC41LS40LTIzLjEtMy44LTI5LjEtMTMuNC02LjktMTEuMi0zLjctMjcuOS0zLjItNDAuNC42LTE0LjgtNC0yOS43LjktNDQuMUMzNC41IDguNSA0OC4xIDUuMSA2Mi44IDQiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGQ9Ik02My4zIDEyMS45aC0yLjVjLTQuMS0uMS0xMC4zLS44LTE2LjQtMy4zLTUuOS0yLjQtMTAuMi01LjgtMTMtMTAuMy01LjYtOS4xLTQuNi0yMS42LTMuNy0zMi43LjItMi44LjQtNS40LjUtNy45LjItNS4yLS4yLTEwLjYtLjctMTUuNy0uOC05LjQtMS42LTE5LjEgMS41LTI4LjUgMi40LTcgNi43LTEyIDEzLjItMTUuMiA1LjEtMi41IDExLjQtMy45IDIwLjQtNC42Qzc2IDMuNiA4OS4zIDUuNSA5NiAxOC44YzQuNCAxMC43IDQuNCAyMi4yIDQuNSAzMy4zIDAgNC4yIDAgOC41LjMgMTIuNy4xIDEuMy4yIDIuNi4yIDMuOS44IDEyLjIgMS43IDI2LTMuOSAzNy4yLTIuOCA1LjctNy43IDkuOS0xNC40IDEyLjYtNS40IDIuMi0xMi4yIDMuNC0xOS40IDMuNHpNNjIuOCA0LjNjLTE0LjEgMS4xLTI3LjkgNC4yLTMzIDE5LjQtMy4xIDkuMy0yLjMgMTguOS0xLjUgMjguMi40IDUuMi45IDEwLjUuNyAxNS44LS4xIDIuNS0uMyA1LjEtLjUgNy45LS45IDExLTEuOSAyMy40IDMuNiAzMi4zIDIuMyAzLjcgOS43IDEyLjUgMjguOCAxMy4yaDIuNWMyMi4xIDAgMzAuMy05LjggMzMuMy0xNS42IDUuNS0xMSA0LjYtMjQuOCAzLjktMzYuOS0uMS0xLjMtLjItMi42LS4yLTMuOS0uMi00LjItLjMtOC41LS4zLTEyLjctLjEtMTEtLjEtMjIuNS00LjQtMzMuMUM5Mi43IDEzIDg4LjIgOSA4MiA2LjdjLTYuNC0yLjEtMTMuNi0yLjQtMTkuMi0yLjR6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iI2ZmZiIgZD0iTTY1LjIgMjIuMmMyLjQgMTQuMiAyNS42IDEwLjQgMjIuMy0zLjktMy0xMi44LTIzLjEtOS4yLTIyLjMgMy45IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBkPSJNNzYuMiAzMS41Yy00LjUgMC0xMC4yLTIuNC0xMS40LTkuMi0uMi0zLjIuOC02LjEgMi45LTguMyAyLjMtMi41IDUuOC0zLjkgOS40LTMuOSA0LjIgMCA5LjIgMi4yIDEwLjYgOC4zLjggMy40LjIgNi40LTEuNyA4LjgtMi4xIDIuNi01LjggNC4zLTkuOCA0LjN6bS0xMC43LTkuM2MuNSAyLjggMS44IDUgMy45IDYuNiAxLjggMS40IDQuMyAyLjEgNi44IDIuMSAzLjcgMCA3LjMtMS42IDkuMy00LjEgMS44LTIuMiAyLjMtNS4xIDEuNi04LjMtMS4zLTUuNy02LTcuNy0xMC03LjctMy40IDAtNi43IDEuNC04LjkgMy43LTEuOSAyLTIuOSA0LjctMi43IDcuN3oiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjZmZmIiBkPSJNMzcuNSAyNC41YzMuMiAxMi4zIDIyLjkgOS4yIDIyLjItMy4yLS45LTE0LjgtMjUuMy0xMi0yMi4yIDMuMiIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PHBhdGggZD0iTTQ4IDMyLjdjLTQuMyAwLTkuMy0yLjEtMTAuOS04LjEtLjctMy41IDAtNi43IDItOS4xIDIuMi0yLjcgNS44LTQuMyA5LjctNC4zIDUuMiAwIDEwLjcgMy4xIDExLjEgMTAuMS4yIDIuOS0uNyA1LjUtMi43IDcuNi0yLjEgMi4zLTUuNiAzLjgtOS4yIDMuOHptLjgtMjAuOGMtMy43IDAtNy4xIDEuNS05LjIgNC0xLjkgMi4zLTIuNSA1LjItMS44IDguNUMzOS4yIDMwIDQ0IDMyIDQ4IDMyYzMuNCAwIDYuNy0xLjMgOC44LTMuNiAxLjgtMS45IDIuNy00LjQgMi41LTcuMS0uMi00LjMtMy4xLTkuNC0xMC41LTkuNHoiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjZmZmIiBkPSJNNjggMzkuMmMwIDEuOC40IDMuOS4xIDUuOS0uNS45LTEuNCAxLTIuMiAxLjMtMS4xLS4yLTItLjktMi41LTEuOS0uMy0yLjIuMS00LjQuMi02LjZsNC40IDEuM3oiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGQ9Ik02NS45IDQ2LjhjLTEuMy0uMi0yLjMtMS0yLjgtMi4xLS4yLTEuNi0uMS0zLjEgMC00LjYuMS0uNy4xLTEuNC4xLTIuMXYtLjRsNS4xIDEuNnYuMmMwIC42LjEgMS4yLjEgMS45LjEgMS4zLjIgMi43IDAgNHYuMWMtLjQuOC0xLjEgMS0xLjggMS4zLS4yLS4xLS40IDAtLjcuMXptLTIuMi0yLjRjLjQuOSAxLjIgMS41IDIuMSAxLjcuMi0uMS40LS4xLjUtLjIuNi0uMiAxLjEtLjQgMS40LS45LjItMS4yLjEtMi41IDAtMy44IDAtLjYtLjEtMS4yLS4xLTEuN2wtMy44LTEuMmMwIC42LS4xIDEuMi0uMSAxLjctLjEgMS42LS4yIDMgMCA0LjR6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZD0iTTQ2LjMgMjIuNWMwIDItMS41IDMuNi0zLjMgMy42LTEuOCAwLTMuMy0xLjYtMy4zLTMuNnMxLjUtMy42IDMuMy0zLjZjMS44IDAgMy4zIDEuNiAzLjMgMy42IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iI2ZmZiIgZD0iTTQ1LjIgMjMuM2MwIC41LS40LjktLjguOXMtLjgtLjQtLjgtLjkuNC0uOS44LS45Yy41IDAgLjguNC44LjkiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBkPSJNNzQuMiAyMS42YzAgMi0xLjUgMy42LTMuMyAzLjYtMS44IDAtMy4zLTEuNi0zLjMtMy42czEuNS0zLjYgMy4zLTMuNmMxLjggMCAzLjMgMS42IDMuMyAzLjYiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBmaWxsPSIjZmZmIiBkPSJNNzMuMiAyMi40YzAgLjUtLjMuOS0uOC45LS40IDAtLjgtLjQtLjgtLjlzLjMtLjkuOC0uOWMuNCAwIC44LjQuOC45TTU4LjQgMzljLTEuNSAzLjUuOCAxMC42IDQuOCA1LjQtLjMtMi4yLjEtNC40LjItNi42bC01IDEuMnoiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGQ9Ik02MC41IDQ2LjZjLS43IDAtMS40LS40LTEuOS0xLjItMS4xLTEuNi0xLjMtNC42LS41LTYuNWwuMS0uMiA1LjUtMS40di40bC0uMSAyLjJjLS4xIDEuNS0uMiAyLjkgMCA0LjR2LjFsLS4xLjFjLTEgMS40LTIgMi4xLTMgMi4xem0tMS44LTcuM2MtLjYgMS43LS40IDQuNC41IDUuNy40LjYuOC45IDEuMy45LjcgMCAxLjUtLjYgMi4zLTEuNi0uMi0xLjUtLjEtMyAuMS00LjRsLjEtMS43LTQuMyAxLjF6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGNsaXAtcnVsZT0iZXZlbm9kZCIgZmlsbD0iI0Y2RDJBMiIgZD0iTTU4LjkgMzIuMmMtMi43LjItNC45IDMuNS0zLjUgNiAxLjkgMy40IDYtLjMgOC42IDAgMyAuMSA1LjQgMy4yIDcuOC42IDIuNy0yLjktMS4yLTUuNy00LjEtN2wtOC44LjR6IiBjbGlwLXBhdGg9InVybCgjZ28tb3JpZ2luYWwtYikiLz48cGF0aCBmaWxsPSIjMjMxRjIwIiBkPSJNNjkuNyA0MC4yYy0uOSAwLTEuOC0uNC0yLjctLjgtLjktLjQtMS45LS44LTMtLjhoLS4zYy0uOCAwLTEuNy4zLTIuNy43LTEuMS40LTIuMi43LTMuMi43LTEuMiAwLTIuMS0uNS0yLjctMS42LS43LTEuMi0uNi0yLjYuMS0zLjkuOC0xLjUgMi4yLTIuNCAzLjctMi42bDguOS0uNGguMWMyLjIuOSA0LjcgMi42IDUuMiA0LjYuMiAxLS4xIDItLjkgMi45LS44LjktMS42IDEuMi0yLjUgMS4yek02NC4xIDM4YzEuMSAwIDIuMi41IDMuMi45LjkuNCAxLjcuNyAyLjUuNy43IDAgMS4zLS4zIDEuOS0uOS43LS43LjktMS41LjgtMi4zLS40LTEuNy0yLjgtMy4zLTQuNy00LjFsLTguNy40Yy0xLjMuMS0yLjUgMS0zLjIgMi4yLS42IDEuMS0uNiAyLjMtLjEgMy4zLjUuOSAxLjEgMS4zIDIuMSAxLjMuOSAwIDEuOS0uNCAyLjktLjcgMS4xLS40IDItLjcgMy0uNyAwLS4yLjEtLjIuMy0uMXoiIGNsaXAtcGF0aD0idXJsKCNnby1vcmlnaW5hbC1iKSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgY2xpcC1ydWxlPSJldmVub2RkIiBkPSJNNTguNiAzMi4xYy0uMi00LjcgOC44LTUuMyA5LjgtMS40IDEuMSA0LTkuNCA0LjktOS44IDEuNCIgY2xpcC1wYXRoPSJ1cmwoI2dvLW9yaWdpbmFsLWIpIi8+PC9zdmc+Cg==",
          helm: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjMEYxNjg5IiBkPSJNMzUuNSAzMC41Yy0uMi0uMS0uMy0uMy0uNS0uNC0zLjItMy4xLTUuNy02LjgtNy4yLTExLjEtLjQtMS4yLS43LTIuNC0uNy0zLjd2LS40Yy4xLTEuNyAxLjItMi41IDIuOC0yLjEuNS4xIDEgLjMgMS40LjYgMS44LjkgMy4yIDIuMiA0LjUgMy43IDIuMyAyLjUgNC4yIDUuNSA1LjUgOC43IDAgLjEuMS4yLjEuMnMuMS4xLjIuMWM2LjItMy44IDEzLjMtNi4xIDIwLjYtNi41LS4xLS4yLS4xLS40LS4xLS42LS43LTMuMS0xLTYuNC0uNy05LjYuMS0xLjkuNS0zLjggMS4xLTUuNy4zLTEgLjgtMS44IDEuNC0yLjYuMi0uMy41LS41LjgtLjcuNi0uNCAxLjQtLjQgMiAwIC42LjQgMS4xIDEgMS41IDEuNy42IDEuMiAxLjEgMi41IDEuMyAzLjguNiAyLjguOCA1LjcuNSA4LjYtLjEgMS43LS40IDMuNS0uOSA1LjIgMS44LjMgMy42LjYgNS40IDEgMS44LjQgMy41LjkgNS4yIDEuNiAxLjcuNiAzLjQgMS40IDUgMi4yIDEuNi44IDMuMSAxLjggNC43IDIuNy4xLS4xLjEtLjIuMi0uNCAxLjctNC43IDQuNi04LjkgOC40LTEyLjIuOS0uOCAxLjktMS40IDMtMS44LjMtLjEuNi0uMi45LS4yIDEuNi0uMiAyLjMuOCAyLjQgMi4xLjEuOSAwIDEuOC0uMiAyLjctLjYgMi4zLTEuNSA0LjQtMi43IDYuNC0xLjcgMi45LTMuOCA1LjQtNi40IDcuNS0uMS4xLS4yLjEtLjMuMyAyLjUgMi40IDQuOCA1LjEgNi44IDgtLjIgMC0uMy4xLS40LjFIOTNjLS4zIDAtLjYtLjItLjgtLjQtNS45LTYuNi0xMy44LTEwLjgtMjIuNC0xMi4xLTIuNS0uNC01LjEtLjUtNy43LS4zLTcuNi41LTE1IDMuNC0yMC45IDguMy0xLjUgMS4yLTMgMi42LTQuMyA0LjEtLjIuMy0uNi41LTEgLjVoLTguM2MuMi0uNiAxLjctMi44IDMuNS00LjggMS41LTEuNiAyLjktMyA0LjQtNC41em02NS40IDU4LjljLTEuOCAyLjYtMy44IDQuOS02LjEgNy4xLjIuMi4zLjMuNS40IDMuOSAzLjMgNi45IDcuNiA4LjYgMTIuNS40IDEuMi42IDIuNS42IDMuNyAwIC4zLS4xLjYtLjIgMS0uMy45LTEuMiAxLjUtMi4xIDEuMy0uNi0uMS0xLjItLjMtMS43LS41LS44LS40LTEuNi0uOS0yLjMtMS41LTMuOC0zLjItNi43LTcuNC04LjQtMTIuMS0uMS0uMS0uMS0uMy0uMi0uNS0yIDEuNC00LjEgMi42LTYuMyAzLjZzLTQuNSAxLjktNi44IDIuNWMtMi40LjYtNC43IDEuMS03LjIgMS40LjEuMi4xLjQuMS42LjggMy4xIDEgNi4zLjggOS41LS4xIDItLjUgMy45LTEuMSA1LjgtLjMuOC0uNyAxLjUtMS4xIDIuMy0uMi4zLS40LjUtLjYuOC0xIDEuMS0yLjIgMS4xLTMuMiAwLS40LS40LS43LS45LTEtMS41LS44LTEuNS0xLjItMy4xLTEuNS00LjgtLjQtMi4zLS41LTQuNi0uNC02LjkuMS0xLjcuMy0zLjQuNy01IDAtLjEuMS0uMy4xLS40IDAgMCAwLS4xLS4xLS4yLTcuMy0uNC0xNC4zLTIuNi0yMC42LTYuNWwtLjMuNmMtMS44IDQuMi00LjQgNy45LTcuOCAxMC44LS45LjgtMS45IDEuNC0zIDEuOC0uNS4yLTEuMS4zLTEuNi4yLS42LS4xLTEuMS0uNS0xLjQtMS4yLS40LS45LS4zLTEuOC0uMi0yLjcuMi0xLjMuNi0yLjUgMS4xLTMuNyAxLjUtMy43IDMuOS03IDYuNy05LjguMS0uMS4yLS4yLjQtLjMgMC0uMS4xLS4xLjEtLjItMi43LTIuNC01LjItNS4xLTcuMi04LjEuMyAwIC40LS4xLjYtLjFoOGMuNCAwIC43LjIuOS40IDIuOSAzLjEgNi4zIDUuNiAxMCA3LjUgMy45IDIuMSA4LjIgMy40IDEyLjYgMy44IDEyIDEuMiAyMi4zLTIuNSAzMC45LTExLjEuNC0uNC45LS43IDEuNS0uNmg4LjFsLjEuMXptLTExLjEtMzljLjcgMCAxLjQuMSAyLjEgMCAuOC0uMSAxLjMuMiAxLjkuNyAzLjIgMyA2LjQgNiA5LjcgOWwuNS41Yy4yLS4yLjQtLjMuNi0uNSAzLjMtMy4xIDYuNy02LjIgOS45LTkuMy4zLS4zLjctLjQgMS4xLS40aDIuNXYyNy40Yy0uNC4xLTYuMy4yLTcgMFY2My45bC0uMS0uMWMtMi4zIDIuMS00LjYgNC4zLTYuOSA2LjQtMi4zLTIuMi00LjYtNC4zLTctNi40bC0uMS4xdjE0aC03Yy0uMi0uNS0uMy0yNS45LS4yLTI3LjV6bS02NC4yIDBoNi45Yy4yLjUuMiAyNi44IDAgMjcuNGgtNi45Yy0uMS0xLjcgMC0zLjUgMC01LjJ2LTUuMkgxN3YxMC4zYy0uNS4yLTYuNC4yLTcgMFY1MC40aDd2OS43Yy41LjIgNy44LjIgOC42IDB2LTkuN3ptMTUuMiAyNy40VjUwLjVjLjQtLjEgMTUuNi0uMiAxNi42LS4xdjUuOGMtLjIgMC0uNS4xLS43LjFoLTguOXY0LjVoOC41djZoLTguNGMtLjIuNS0uMiA0LjEtLjEgNS4xLjIgMCAuNS4xLjcuMWg4Ljl2NS44SDQwLjh6bTI0LjYgMGMtLjEtLjctLjEtMjYuOSAwLTI3LjRoNi45djIwLjJjLjMgMCAuNSAwIC44LjFIODJ2Ny4ybC0xNi42LS4xeiIvPjwvc3ZnPg0K",
          argocd:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbG5zOnhsaW5rPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5L3hsaW5rIiB2aWV3Qm94PSIwIDAgMTI4IDEyOCI+PGRlZnM+PGNsaXBQYXRoIGlkPSJhcmdvY2Qtb3JpZ2luYWwtZSI+PHBhdGggZD0iTTQyIDQxaDQ0djUxSDQyem0wIDAiLz48L2NsaXBQYXRoPjxjbGlwUGF0aCBpZD0iYXJnb2NkLW9yaWdpbmFsLWQiPjxwYXRoIGQ9Ik0wIDBoMTI4djEyOEgweiIvPjwvY2xpcFBhdGg+PGNsaXBQYXRoIGlkPSJhcmdvY2Qtb3JpZ2luYWwtYyI+PHBhdGggZD0iTTAgMGgxMjh2MTI4SDB6Ii8+PC9jbGlwUGF0aD48Y2xpcFBhdGggaWQ9ImFyZ29jZC1vcmlnaW5hbC1mIj48cGF0aCBkPSJNODUuNjk1IDQxLjEzM2wtMi41NSA1OC4yMzhINDQuODg3bC0yLjEyNS01OC4yMzgiLz48L2NsaXBQYXRoPjxjbGlwUGF0aCBpZD0iYXJnb2NkLW9yaWdpbmFsLWIiPjxwYXRoIGQ9Ik0wIDBoMTI4djEyOEgweiIvPjwvY2xpcFBhdGg+PG1hc2sgaWQ9ImFyZ29jZC1vcmlnaW5hbC1sIj48ZyBmaWx0ZXI9InVybCgjYXJnb2NkLW9yaWdpbmFsLWEpIj48cGF0aCBkPSJNMCAwaDEyOHYxMjhIMHoiIGZpbGwtb3BhY2l0eT0iLjI1MSIvPjwvZz48L21hc2s+PG1hc2sgaWQ9ImFyZ29jZC1vcmlnaW5hbC1oIj48ZyBmaWx0ZXI9InVybCgjYXJnb2NkLW9yaWdpbmFsLWEpIj48cGF0aCBkPSJNMCAwaDEyOHYxMjhIMHoiIGZpbGwtb3BhY2l0eT0iLjIyIi8+PC9nPjwvbWFzaz48bWFzayBpZD0iYXJnb2NkLW9yaWdpbmFsLWoiPjxnIGZpbHRlcj0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtYSkiPjxwYXRoIGQ9Ik0wIDBoMTI4djEyOEgweiIgZmlsbC1vcGFjaXR5PSIuNTAyIi8+PC9nPjwvbWFzaz48ZyBpZD0iYXJnb2NkLW9yaWdpbmFsLWkiIGNsaXAtcGF0aD0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtYikiPjxwYXRoIGQ9Ik01OC40ODggMzAuNTA4YTIuOTc0IDIuOTc0IDAgMTEtNS45NDgtLjAwMyAyLjk3NCAyLjk3NCAwIDAxNS45NDguMDAzem0wIDAiIGZpbGw9IiNmYmRmYzMiLz48L2c+PGcgaWQ9ImFyZ29jZC1vcmlnaW5hbC1nIiBjbGlwLXBhdGg9InVybCgjYXJnb2NkLW9yaWdpbmFsLWMpIj48cGF0aCBkPSJNODQuNDIyIDY1LjM2M3MyLjU1LTIyLjUzMS0uODUyLTMxLjAzMUM3Ny4xOTUgMTkuNDUzIDYyLjMxNiAyMC43MyA2Mi4zMTYgMjAuNzNzOC41IDMuMzk5IDguOTI2IDE2LjE1M2MuNDI2IDguOTI2IDAgMjIuMTA1IDAgMjIuMTA1em0wIDAiIGZpbGw9IiNlMzRlM2IiLz48L2c+PGcgaWQ9ImFyZ29jZC1vcmlnaW5hbC1rIiBjbGlwLXBhdGg9InVybCgjYXJnb2NkLW9yaWdpbmFsLWQpIj48cGF0aCBkPSJNODMuMTQ1IDkwLjg2N1Y4Ny40N2MtNS45NSAzLjM5OC0xMi4zMjkgNi44LTE5Ljk3NyA2LjgtOC41MDQgMC0xNC4wMzEtMy44MjQtMTkuNTU1LTYuOGwuNDIyIDMuMzk4czYuMzggNi44MDUgMTkuNTU1IDYuODA1YzEyLjMyOC0uNDI2IDE5LjU1NS02LjgwNSAxOS41NTUtNi44MDV6bTAgMCIgZmlsbD0iI2U5NjU0YiIvPjwvZz48ZmlsdGVyIGlkPSJhcmdvY2Qtb3JpZ2luYWwtYSIgZmlsdGVyVW5pdHM9Im9iamVjdEJvdW5kaW5nQm94IiB4PSIwJSIgeT0iMCUiIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiPjxmZUNvbG9yTWF0cml4IGluPSJTb3VyY2VHcmFwaGljIiB2YWx1ZXM9IjAgMCAwIDAgMSAwIDAgMCAwIDEgMCAwIDAgMCAxIDAgMCAwIDEgMCIvPjwvZmlsdGVyPjwvZGVmcz48cGF0aCBkPSJNNDQuMDM1IDg5LjU5NHMtLjg0NyAyLjU1LTIuMTI1IDMuODI0YTMuODQ0IDMuODQ0IDAgMDEtMi45NzIgMS4yNzcgNDkuOTQ2IDQ5Ljk0NiAwIDAxLTYuMzggMS4yNzRzMi45NzcuNDI2IDYuMzguODUxYzEuMjczIDAgMS4yNzMgMCAyLjEyNC40MjYgMi4xMjYgMCAyLjk3My0xLjI3NyAyLjk3My0xLjI3N3ptMzkuMTEgMHMuODUxIDIuNTUgMi4xMjUgMy44MjRhMy44NTggMy44NTggMCAwMDIuOTc2IDEuMjc3IDQ5LjggNDkuOCAwIDAwNi4zNzUgMS4yNzRzLTIuOTczLjQyNi02LjguODUxYy0xLjI3NCAwLTEuMjc0IDAtMi4xMjYuNDI2LTIuNTUgMC0yLjk3Ni0xLjI3Ny0yLjk3Ni0xLjI3N3ptMCAwIiBmaWxsPSIjZTk2NTRiIi8+PHBhdGggZD0iTTEwOS45MjYgNDcuNTA4YzAgMjUuMzU1LTIwLjU1NSA0NS45MS00NS45MSA0NS45MS0yNS4zNTYgMC00NS45MS0yMC41NTUtNDUuOTEtNDUuOTEgMC0yNS4zNTIgMjAuNTU0LTQ1LjkwNiA0NS45MS00NS45MDYgMjUuMzU1IDAgNDUuOTEgMjAuNTU0IDQ1LjkxIDQ1LjkwNnptMCAwIiBmaWxsPSIjYjZjZmVhIi8+PHBhdGggZD0iTTEwOC4yMjcgNDcuNTA4YzAgMjQuNDE4LTE5Ljc5MyA0NC4yMS00NC4yMTEgNDQuMjEtMjQuNDE0IDAtNDQuMjA3LTE5Ljc5Mi00NC4yMDctNDQuMjFDMTkuODA5IDIzLjA5NCAzOS42MDIgMy4zIDY0LjAxNiAzLjNjMjQuNDE4IDAgNDQuMjEgMTkuNzkzIDQ0LjIxIDQ0LjIwN3ptMCAwIiBmaWxsPSIjZTZmNWY4Ii8+PHBhdGggZD0iTTEwMC4xNDggNDguMzZjMCAxOS45NTYtMTYuMTc1IDM2LjEzMi0zNi4xMzIgMzYuMTMyLTE5Ljk1NCAwLTM2LjEzMy0xNi4xNzYtMzYuMTMzLTM2LjEzMyAwLTE5Ljk1MyAxNi4xOC0zNi4xMzIgMzYuMTMzLTM2LjEzMiAxOS45NTcgMCAzNi4xMzIgMTYuMTggMzYuMTMyIDM2LjEzMnptMCAwIiBmaWxsPSIjZDBlOGYwIi8+PHBhdGggZD0iTTQyLjc2MiA2NS4zNjNzMi45NzYgNDguMDM1IDIuOTc2IDQ4Ljg4N2MwIC40MjIuNDI2IDEuMjczLTEuNzAzIDIuMTI1LTIuMTI1Ljg0OC04LjkyNiAyLjU1LTguOTI2IDIuNTVoMTAuMjAzYzQuNjc2IDAgNC42NzYtMy44MjcgNC42NzYtNC42NzUgMC0uODUyIDEuMjc0LTE5LjEyOSAxLjI3NC0xOS4xMjlzLjQyNSAyMS42OC40MjUgMjIuNTI3YzAgLjg1Mi0uNDI1IDIuMTI1LTMuMzk4IDIuOTc3LTIuMTI1LjQyNi04LjUwNCAxLjctOC41MDQgMS43aDkuNzc4YzUuOTUzIDAgNS45NTMtMy44MjUgNS45NTMtMy44MjVsMS4yNzMtMTkuMTI5cy40MjYgMTkuMTI5LjQyNiAyMS4yNTRjMCAxLjctMS4yNzQgMi45NzctNS45NTMgMy44MjQtMi45NzMuODUyLTYuODAxIDEuNzAzLTYuODAxIDEuNzAzaDExLjA1NWM1LjUyMy0uNDI1IDYuMzc1LTQuMjU0IDYuMzc1LTQuMjU0bDkuMzUxLTQ3LjYwOXptMCAwIiBmaWxsPSIjZWU3OTRiIi8+PHBhdGggZD0iTTg1LjI3IDY1LjM2M3MtMi45NzMgNDguMDM1LTIuOTczIDQ4Ljg4N2MwIC40MjItLjQyNiAxLjI3MyAxLjcgMi4xMjUgMi4xMjQuODQ4IDguOTI1IDIuNTUgOC45MjUgMi41NUg4Mi43MTljLTQuNjc2IDAtNC42NzYtMy44MjctNC42NzYtNC42NzUgMC0uODUyLTEuMjczLTE5LjEyOS0xLjI3My0xOS4xMjlzLS40MjYgMjEuNjgtLjQyNiAyMi41MjdjMCAuODUyLjQyNiAyLjEyNSAzLjQwMiAyLjk3N2w4LjUgMS43SDc4LjQ3Yy01Ljk1IDAtNS45NS0zLjgyNS01Ljk1LTMuODI1bC0xLjI3Ny0xOS4xMjlzLS40MjYgMTkuMTI5LS40MjYgMjEuMjU0YzAgMS43IDEuMjc4IDIuOTc3IDUuOTU0IDMuODI0IDIuOTc2Ljg1MiA2LjggMS43MDMgNi44IDEuNzAzSDcyLjUyYy01LjUyOC0uNDI1LTYuMzgtNC4yNTQtNi4zOC00LjI1NEw1Ni43OSA3NC4yOXptLjQyNS0yMy4zNzljMCAxMS45MDMtOS43NzcgMjEuMjU0LTIxLjI1NCAyMS4yNTQtMTEuNDc2IDAtMjEuMjU0LTkuNzc3LTIxLjI1NC0yMS4yNTQgMC0xMS40NzYgOS43NzgtMjEuMjU0IDIxLjI1NC0yMS4yNTQgMTEuNDc3IDAgMjEuMjU0IDkuMzUyIDIxLjI1NCAyMS4yNTR6bTAgMCIgZmlsbD0iI2VlNzk0YiIvPjxnIGNsaXAtcGF0aD0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtZSkiPjxnIGNsaXAtcGF0aD0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtZikiPjxwYXRoIGQ9Ik0xMDIuMjczIDUzLjQ2YzAgMjAuODk1LTE2LjkzNyAzNy44MzMtMzcuODMyIDM3LjgzMy0yMC44OTQgMC0zNy44MzItMTYuOTM4LTM3LjgzMi0zNy44MzIgMC0yMC44OTUgMTYuOTM4LTM3LjgzMiAzNy44MzItMzcuODMyIDIwLjg5NSAwIDM3LjgzMiAxNi45MzcgMzcuODMyIDM3LjgzMnptMCAwIiBmaWxsPSIjZWU3OTRiIi8+PC9nPjwvZz48dXNlIHhsaW5rOmhyZWY9IiNhcmdvY2Qtb3JpZ2luYWwtZyIgbWFzaz0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtaCkiLz48dXNlIHhsaW5rOmhyZWY9IiNhcmdvY2Qtb3JpZ2luYWwtaSIgbWFzaz0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtaikiLz48cGF0aCBkPSJNNzEuNjY4IDczLjg2M2MwIDcuMjI3LTMuNDAyIDExLjkwNy03LjY1MiAxMS45MDdzLTcuNjUzLTUuNTI4LTcuNjUzLTEyLjc1NGMwIDAgMy40MDMgNi44IDguMDc4IDYuOCA0LjY3NiAwIDcuMjI3LTUuOTUzIDcuMjI3LTUuOTUzem0wIDAiIGZpbGw9IiMwMTAxMDEiLz48cGF0aCBkPSJNNzEuNjY4IDczLjg2M2MwIDQuNjgtMy40MDIgNy4yMjctNy42NTIgNy4yMjdzLTcuMjI3LTMuMzk5LTcuMjI3LTcuNjQ5YzAgMCAzLjQwMiA0LjI1IDguMDc4IDQuMjUgNC42NzYgMCA2LjgwMS0zLjgyOCA2LjgwMS0zLjgyOHptMCAwIiBmaWxsPSIjZmZmIi8+PHBhdGggZD0iTTkyLjA3IDUzLjg4N2MwIDcuMjc3LTUuODk4IDEzLjE3NS0xMy4xNzUgMTMuMTc1LTcuMjc4IDAtMTMuMTgtNS44OTgtMTMuMTgtMTMuMTc1IDAtNy4yNzggNS45MDItMTMuMTggMTMuMTgtMTMuMTggNy4yNzcgMCAxMy4xNzUgNS45MDIgMTMuMTc1IDEzLjE4em0tMjkuNzU0IDBjMCA3LjI3Ny01LjkwMiAxMy4xNzUtMTMuMTggMTMuMTc1LTcuMjc3IDAtMTMuMTc1LTUuODk4LTEzLjE3NS0xMy4xNzUgMC03LjI3OCA1Ljg5OC0xMy4xOCAxMy4xNzYtMTMuMTggNy4yNzcgMCAxMy4xOCA1LjkwMiAxMy4xOCAxMy4xOHptMCAwIiBmaWxsPSIjZTk2NTRiIi8+PHBhdGggZD0iTTg5LjA5OCA1My44ODdjMCA1LjYzMy00LjU3IDEwLjIwMy0xMC4yMDMgMTAuMjAzLTUuNjMzIDAtMTAuMjA0LTQuNTctMTAuMjA0LTEwLjIwMyAwLTUuNjM3IDQuNTctMTAuMjAzIDEwLjIwNC0xMC4yMDMgNS42MzIgMCAxMC4yMDMgNC41NjYgMTAuMjAzIDEwLjIwM3ptLTMwLjYxIDBjMCA1LjYzMy00LjU2NiAxMC4yMDMtMTAuMTk5IDEwLjIwMy01LjYzNyAwLTEwLjIwMy00LjU3LTEwLjIwMy0xMC4yMDNhMTAuMjAxIDEwLjIwMSAwIDAxMTAuMjAzLTEwLjIwM2M1LjYzMyAwIDEwLjIgNC41NjYgMTAuMiAxMC4yMDN6bTAgMCIgZmlsbD0iI2ZmZiIvPjxwYXRoIGQ9Ik01MS4yNjIgNTIuNjFhMi45NzUgMi45NzUgMCAxMS01Ljk1LjAwMyAyLjk3NSAyLjk3NSAwIDAxNS45NS0uMDA0em0zMC42MDkgMGEyLjk3NiAyLjk3NiAwIDExLTUuOTUxLjAwMSAyLjk3NiAyLjk3NiAwIDAxNS45NTEtLjAwMnptMCAwIiBmaWxsPSIjMDEwMTAxIi8+PHBhdGggZD0iTTE3LjI1OCA1OC45ODhhMi4wMDUgMi4wMDUgMCAwMS0yLjEyNS0yLjEyNVYzOS44NmEyLjAwOCAyLjAwOCAwIDAxLjU4Mi0xLjU0MyAyLjAwOCAyLjAwOCAwIDAxMS41NDMtLjU4MiAyLjAwNSAyLjAwNSAwIDAxMi4xMjUgMi4xMjV2MTcuMDA0Yy4wMzUuNTctLjE4IDEuMTMzLS41ODYgMS41NGEyLjAwOCAyLjAwOCAwIDAxLTEuNTQuNTg1em05Mi42NjggMGEyLjAwMyAyLjAwMyAwIDAxLTEuNTQtLjU4NiAyLjAwOCAyLjAwOCAwIDAxLS41ODUtMS41MzlWMzkuODZhMi4wMTEgMi4wMTEgMCAwMS41ODYtMS41NDMgMiAyIDAgMDExLjUzOS0uNTgyIDIgMiAwIDAxMS41MzkuNTgyYy40MS40MDcuNjIuOTcuNTg2IDEuNTQzdjE3LjAwNGExLjk5NCAxLjk5NCAwIDAxLS41ODYgMS41NCAyLjAwMyAyLjAwMyAwIDAxLTEuNTQuNTg1em0wIDAiIGZpbGw9IiNiNmNmZWEiLz48cGF0aCBkPSJNNTEuNjg4IDEzLjUwNGEyLjEyNSAyLjEyNSAwIDExLTQuMjUgMCAyLjEyNSAyLjEyNSAwIDAxNC4yNSAwek0zNC4yNjIgNzAuODlhMS41NTkgMS41NTkgMCAwMS0xLjI3OC0uNDI1Yy01LjEwMS02LjM3NS03LjY1Mi0xNC40NTMtNy42NTItMjIuNTMxYTM3LjkzMyAzNy45MzMgMCAwMTUuMTAyLTE5LjEzIDQxLjY0MSA0MS42NDEgMCAwMTEzLjYwMS0xMy42IDEuODczIDEuODczIDAgMDEyLjEzLjQyNSAxLjg3NCAxLjg3NCAwIDAxLS40MjcgMi4xMjUgMzQuMzA1IDM0LjMwNSAwIDAwLTE3LjQzIDI5Ljc1NCAzMy40ODcgMzMuNDg3IDAgMDA3LjIyNyAyMC44MzJjLjQyNi40MjYuNDI2IDEuNy0uNDI2IDIuMTI1LS40MjUuNDI2LS40MjUuNDI2LS44NDcuNDI2em0wIDAiIGZpbGw9IiNmZmYiLz48dXNlIHhsaW5rOmhyZWY9IiNhcmdvY2Qtb3JpZ2luYWwtayIgbWFzaz0idXJsKCNhcmdvY2Qtb3JpZ2luYWwtbCkiLz48L3N2Zz4K",
          terraform:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48ZyBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik03Ny45NDEgNDQuNXYzNi44MzZMNDYuMzI0IDYyLjkxOFYyNi4wODJ6bTAgMCIgZmlsbD0iIzVjNGVlNSIvPjxwYXRoIGQ9Ik04MS40MSA4MS4zMzZsMzEuNjMzLTE4LjQxOFYyNi4wODJMODEuNDEgNDQuNXptMCAwIiBmaWxsPSIjNDA0MGIyIi8+PHBhdGggZD0iTTExLjI0MiA0Mi4zNkw0Mi44NiA2MC43NzZWMjMuOTQxTDExLjI0MiA1LjUyM3ptMCAwTTc3Ljk0MSA4NS4zNzVMNDYuMzI0IDY2Ljk1N3YzNi44MmwzMS42MTcgMTguNDE4em0wIDAiIGZpbGw9IiM1YzRlZTUiLz48L2c+PC9zdmc+Cg==",
          git: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjRjM0RjI5IiBkPSJNMTI0LjczNyA1OC4zNzhMNjkuNjIxIDMuMjY0Yy0zLjE3Mi0zLjE3NC04LjMyLTMuMTc0LTExLjQ5NyAwTDQ2LjY4IDE0LjcxbDE0LjUxOCAxNC41MThjMy4zNzUtMS4xMzkgNy4yNDMtLjM3NSA5LjkzMiAyLjMxNCAyLjcwMyAyLjcwNiAzLjQ2MSA2LjYwNyAyLjI5NCA5Ljk5M2wxMy45OTIgMTMuOTkzYzMuMzg1LTEuMTY3IDcuMjkyLS40MTMgOS45OTQgMi4yOTUgMy43OCAzLjc3NyAzLjc4IDkuOSAwIDEzLjY3OWE5LjY3MyA5LjY3MyAwIDAxLTEzLjY4MyAwIDkuNjc3IDkuNjc3IDAgMDEtMi4xMDUtMTAuNTIxTDY4LjU3NCA0Ny45MzNsLS4wMDIgMzQuMzQxYTkuNzA4IDkuNzA4IDAgMDEyLjU1OSAxLjgyOGMzLjc3OCAzLjc3NyAzLjc3OCA5Ljg5OCAwIDEzLjY4My0zLjc3OSAzLjc3Ny05LjkwNCAzLjc3Ny0xMy42NzkgMC0zLjc3OC0zLjc4NC0zLjc3OC05LjkwNSAwLTEzLjY4M2E5LjY1IDkuNjUgMCAwMTMuMTY3LTIuMTFWNDcuMzMzYTkuNTgxIDkuNTgxIDAgMDEtMy4xNjctMi4xMTFjLTIuODYyLTIuODYtMy41NTEtNy4wNi0yLjA4My0xMC41NzZMNDEuMDU2IDIwLjMzMyAzLjI2NCA1OC4xMjNhOC4xMzMgOC4xMzMgMCAwMDAgMTEuNWw1NS4xMTcgNTUuMTE0YzMuMTc0IDMuMTc0IDguMzIgMy4xNzQgMTEuNDk5IDBsNTQuODU4LTU0Ljg1OGE4LjEzNSA4LjEzNSAwIDAwLS4wMDEtMTEuNTAxeiIvPjwvc3ZnPg==",
          githubactions:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjMjA4OGZmIiBkPSJNMjYuNjY2IDBDMTEuOTcgMCAwIDExLjk3IDAgMjYuNjY2YzAgMTIuODcgOS4xODEgMjMuNjUxIDIxLjMzNCAyNi4xM3YzNy44N2MwIDExLjc3IDkuNjggMjEuMzM0IDIxLjMzMiAyMS4zMzRoLjE5NWMxLjMwMiA5LjAyMyA5LjEgMTYgMTguNDczIDE2QzcxLjYxMiAxMjggODAgMTE5LjYxMiA4MCAxMDkuMzM0cy04LjM4OC0xOC42NjgtMTguNjY2LTE4LjY2OGMtOS4zNzIgMC0xNy4xNyA2Ljk3Ny0xOC40NzMgMTZoLS4xOTVjLTguNzM3IDAtMTYtNy4xNTItMTYtMTZWNjMuNzc5YTE4LjUxNCAxOC41MTQgMCAwIDAgMTMuMjQgNS41NTVoMi45NTVjMS4zMDMgOS4wMjMgOS4xIDE2IDE4LjQ3MyAxNiA5LjM3MiAwIDE3LjE2OS02Ljk3NyAxOC40Ny0xNmgxMS4wNTdjMS4zMDMgOS4wMjMgOS4xIDE2IDE4LjQ3MyAxNiAxMC4yNzggMCAxOC42NjYtOC4zOSAxOC42NjYtMTguNjY4QzEyOCA1Ni4zODggMTE5LjYxMiA0OCAxMDkuMzM0IDQ4Yy05LjM3MyAwLTE3LjE3MSA2Ljk3Ny0xOC40NzMgMTZINzkuODA1Yy0xLjMwMS05LjAyMy05LjA5OC0xNi0xOC40NzEtMTZzLTE3LjE3MSA2Ljk3Ny0xOC40NzMgMTZoLTIuOTU1Yy02LjQzMyAwLTExLjc5My00LjU4OS0xMi45ODgtMTAuNjcyIDE0LjU4LS4xMzYgMjYuNDE2LTEyLjA1IDI2LjQxNi0yNi42NjJDNTMuMzM0IDExLjk3IDQxLjM2MiAwIDI2LjY2NiAwem0wIDUuMzM0QTIxLjI5MiAyMS4yOTIgMCAwIDEgNDggMjYuNjY2IDIxLjI5NCAyMS4yOTQgMCAwIDEgMjYuNjY2IDQ4IDIxLjI5MiAyMS4yOTIgMCAwIDEgNS4zMzQgMjYuNjY2IDIxLjI5IDIxLjI5IDAgMCAxIDI2LjY2NiA1LjMzNHptLTUuMjE1IDcuNTQxQzE4LjY3IDEyLjg4OSAxNiAxNS4xMjMgMTYgMTguMTY2djE3LjA0M2MwIDQuMDQzIDQuNzA5IDYuNjYzIDguMTQ1IDQuNTMzbDEzLjYzNC04LjQ1NWMzLjI1Ny0yLjAyIDMuMjc0LTcuMDAyLjAzMi05LjA0NWwtMTMuNjM1LTguNTlhNS4wMjQgNS4wMjQgMCAwIDAtMi43MjUtLjc3N3ptLS4xMTcgNS4yOTEgMTMuNjM1IDguNTg4LTEzLjYzNSA4LjQ1NVYxOC4xNjZ6bTQwIDM1LjE2OGExMy4yOSAxMy4yOSAwIDAgMSAxMy4zMzIgMTMuMzMyQTEzLjI5MyAxMy4yOTMgMCAwIDEgNjEuMzM0IDgwIDEzLjI5NCAxMy4yOTQgMCAwIDEgNDggNjYuNjY2YTEzLjI5MyAxMy4yOTMgMCAwIDEgMTMuMzM0LTEzLjMzMnptNDggMGExMy4yOSAxMy4yOSAwIDAgMSAxMy4zMzIgMTMuMzMyQTEzLjI5MyAxMy4yOTMgMCAwIDEgMTA5LjMzNCA4MCAxMy4yOTQgMTMuMjk0IDAgMCAxIDk2IDY2LjY2NmExMy4yOTMgMTMuMjkzIDAgMCAxIDEzLjMzNC0xMy4zMzJ6bS00Mi41NjggNi45NTFhMi42NjcgMi42NjcgMCAwIDAtMS44ODcuNzhsLTYuMyA2LjI5NC0yLjA5My0yLjA4NGEyLjY2NyAyLjY2NyAwIDAgMC0zLjc3MS4wMDYgMi42NjcgMi42NjcgMCAwIDAgLjAwOCAzLjc3MmwzLjk3NCAzLjk2YTIuNjY3IDIuNjY3IDAgMCAwIDMuNzY2LS4wMDFsOC4xODUtOC4xNzRhMi42NjcgMi42NjcgMCAwIDAgLjAwMi0zLjc3MiAyLjY2NyAyLjY2NyAwIDAgMC0xLjg4NC0uNzh6bTQ4IDBhMi42NjcgMi42NjcgMCAwIDAtMS44ODcuNzhsLTYuMyA2LjI5NC0yLjA5My0yLjA4NGEyLjY2NyAyLjY2NyAwIDAgMC0zLjc3MS4wMDYgMi42NjcgMi42NjcgMCAwIDAgLjAwOCAzLjc3MmwzLjk3NCAzLjk2YTIuNjY3IDIuNjY3IDAgMCAwIDMuNzY2LS4wMDFsOC4xODUtOC4xNzRhMi42NjcgMi42NjcgMCAwIDAgLjAwMi0zLjc3MiAyLjY2NyAyLjY2NyAwIDAgMC0xLjg4NC0uNzh6TTYxLjMzNCA5NmExMy4yOTMgMTMuMjkzIDAgMCAxIDEzLjMzMiAxMy4zMzQgMTMuMjkgMTMuMjkgMCAwIDEtMTMuMzMyIDEzLjMzMkExMy4yOTMgMTMuMjkzIDAgMCAxIDQ4IDEwOS4zMzQgMTMuMjk0IDEzLjI5NCAwIDAgMSA2MS4zMzQgOTZ6TTU2IDEwNS4zMzRjLTIuMTkzIDAtNCAxLjgwNy00IDQgMCAyLjE5NSAxLjgwOCA0IDQgNHM0LTEuODA1IDQtNGMwLTIuMTkzLTEuODA3LTQtNC00em0xMC42NjYgMGMtMi4xOTMgMC00IDEuODA3LTQgNCAwIDIuMTk1IDEuODA4IDQgNCA0czQtMS44MDUgNC00YzAtMi4xOTMtMS44MDctNC00LTR6TTU2IDEwOGMuNzUgMCAxLjMzNC41ODUgMS4zMzQgMS4zMzQgMCAuNzUzLS41ODMgMS4zMzItMS4zMzQgMS4zMzItLjc1IDAtMS4zMzQtLjU4LTEuMzM0LTEuMzMyIDAtLjc1LjU4NS0xLjMzNCAxLjMzNC0xLjMzNHptMTAuNjY2IDBjLjc1IDAgMS4zMzQuNTg1IDEuMzM0IDEuMzM0IDAgLjc1My0uNTgzIDEuMzMyLTEuMzM0IDEuMzMyLS43NSAwLTEuMzMyLS41OC0xLjMzMi0xLjMzMiAwLS43NS41ODMtMS4zMzQgMS4zMzItMS4zMzR6Ii8+PHBhdGggZmlsbD0iIzc5YjhmZiIgZD0iTTEwOS4zMzQgOTAuNjY2Yy05LjM4MyAwLTE3LjE4OCA2Ljk5My0xOC40NzcgMTYuMDMxYTIuNjY3IDIuNjY3IDAgMCAwLS4yNjUtLjAxMWwtMi43LjA5YTIuNjY3IDIuNjY3IDAgMCAwLTIuNTc4IDIuNzUxIDIuNjY3IDIuNjY3IDAgMCAwIDIuNzUyIDIuNTc4bDIuNy0uMDg3YTIuNjY3IDIuNjY3IDAgMCAwIC4wOTctLjAwNkM5Mi4xNyAxMjEuMDI5IDk5Ljk2NSAxMjggMTA5LjMzNCAxMjhjMTAuMjc4IDAgMTguNjY2LTguMzg4IDE4LjY2Ni0xOC42NjZzLTguMzg4LTE4LjY2OC0xOC42NjYtMTguNjY4em0wIDUuMzM0YTEzLjI5MyAxMy4yOTMgMCAwIDEgMTMuMzMyIDEzLjMzNCAxMy4yOSAxMy4yOSAwIDAgMS0xMy4zMzIgMTMuMzMyQTEzLjI5MyAxMy4yOTMgMCAwIDEgOTYgMTA5LjMzNCAxMy4yOTQgMTMuMjk0IDAgMCAxIDEwOS4zMzQgOTZ6Ii8+PC9zdmc+Cg==",
          grafana:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48bGluZWFyR3JhZGllbnQgaWQ9ImEiIHgxPSI0NS44NDIiIHgyPSI0NS44NDIiIHkxPSI4OS41NyIgeTI9IjguODAyIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKC0yLjQwNSAyNy4zMTYpIHNjYWxlKDEuNDQ2MykiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmY2VlMWYiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNmMTViMmEiLz48L2xpbmVhckdyYWRpZW50PjxwYXRoIGZpbGw9InVybCgjYSkiIGQ9Ik02OS4xNjIgMGMtOS45MSA2LjQtMTEuNzcgMTQuODY1LTExLjc3IDE0Ljg2NXMuMDAyLjIwNi0uMTAxLjQxMmMtLjYyLjEwNC0xLjAzMy4zMS0xLjU0OS40MTMtLjcyMi4yMDYtMS40NDUuNDEzLTIuMTY4LjgyNmwtMi4xNjguOTNjLTEuNDQ1LjcyMi0yLjg5IDEuMzQxLTQuMzM2IDIuMTY3LTEuMzQyLjgyNi0yLjY4MyAxLjU0OC00LjAyNSAyLjQ3N2ExLjI2NiAxLjI2NiAwIDAgMS0uMzA5LS4yMDVjLTEzLjMxNi01LjE2MS0yNS4wODQgMS4wMzEtMjUuMDg0IDEuMDMxLTEuMDMyIDE0LjI0NSA1LjM2NyAyMy4wMiA2LjYwNiAyNC42NzItLjMxLjkyOS0uNjIgMS43NTQtLjkzIDIuNThhNTIuOTczIDUyLjk3MyAwIDAgMC0yLjE2NiA5LjkxYy0uMTAzLjQxMy0uMTA0IDEuMDMzLS4yMDcgMS40NDVDOC42NzEgNjcuNjEzIDUuMDYgODAuMTAzIDUuMDYgODAuMTAzYzEwLjIxOSAxMS43NjggMjIuMTkzIDEyLjQ5IDIyLjE5MyAxMi40OSAxLjQ0NSAyLjY4NSAzLjMwMiA1LjM2OSA1LjI2NCA3Ljc0My44MjUgMS4wMzIgMS43NTYgMS45NiAyLjU4MiAyLjk5Mi0zLjcxNiAxMC42MzIuNjE5IDE5LjYxMy42MTkgMTkuNjEzIDExLjQ1OC40MTMgMTguOTkyLTQuOTU1IDIwLjU0LTYuMjk3IDEuMTM2LjMxIDIuMjcyLjcyNCAzLjQwNyAxLjAzNGE0Ny4yNSA0Ny4yNSAwIDAgMCAxMC42MzMgMS41NDloNC42NDRDODAuMzEgMTI2Ljk2OSA4OS44MDcgMTI4IDg5LjgwNyAxMjhjNi43MS03LjEyMyA3LjEyMy0xNC4wMzggNy4xMjMtMTUuNjl2LS42MmMxLjM0Mi0xLjAzMyAyLjY4My0yLjA2NCA0LjEyOS0zLjIgMi42ODQtMi4zNzQgNC45NTUtNS4yNjQgNy4wMi04LjE1NC4yMDYtLjIwNy4zMDktLjYyLjYxOC0uODI2IDcuNjM5LjQxMyAxMi45MDMtNC43NDggMTIuOTAzLTQuNzQ4LTEuMjQtNy45NDktNS43OC0xMS43NjgtNi43MS0xMi40OWwtLjEwMy0uMTA0LS4xMDMtLjEwNC0uMTA0LS4xMDNjMC0uNDEzLjEwNC0uOTMuMTA0LTEuNDQ1LjEwMy0uOTMuMTAzLTEuNzU1LjEwMy0yLjU4di0zLjQwN2MwLS4yMDYgMC0uNDEzLS4xMDMtLjcyMmwtLjEwNC0uNzIzLS4xMDMtLjcyM2MtLjEwNC0uOTI5LS4zMS0xLjc1NC0uNDEzLTIuNTgtLjgyNS0zLjQwNi0yLjE2Ni02LjcxLTMuODE4LTkuNDk4LTEuODU4LTIuOTkzLTQuMDI2LTUuNDcxLTYuNTA0LTcuNzQyLTIuNDc3LTIuMTY4LTUuMjY0LTQuMDI1LTguMTU0LTUuMjY0LTIuOTk0LTEuMzQyLTUuODg0LTIuMTY3LTguOTgtMi40NzYtMS40NDYtLjIwNy0zLjA5OC0uMjA3LTQuNTQ0LS4yMDdINzkuNjljLS44MjUuMTAzLTEuNTQ2LjIwNS0yLjI3LjMwOC0zLjA5Ni42Mi01Ljg4MyAxLjc1Ni04LjM2IDMuMjAxLTIuNDc4IDEuNDQ2LTQuNjQ2IDMuNDA3LTYuNTA0IDUuNTc1LTEuODU4IDIuMTY3LTMuMiA0LjQzOC00LjEzIDYuOTE2YTIzLjMxMyAyMy4zMTMgMCAwIDAtMS41NDggNy40MzF2Mi42ODRjMCAuMzEgMCAuNjIuMTA0LjkzLjEwMyAxLjIzOC4zMSAyLjM3NC43MjIgMy41MS43MjMgMi4yNyAxLjc1NiA0LjMzNCAzLjA5OCA2LjA5YTE5Ljk3MyAxOS45NzMgMCAwIDAgNC41NCA0LjMzNWMxLjc1NiAxLjEzNiAzLjQwOCAxLjk2IDUuMjY2IDIuNDc3IDEuODU4LjUxNiAzLjUwOS44MjYgNS4xNi43MjJoMi4zNzZjLjIwNiAwIC40MTItLjEwMS42MTktLjEwMS4yMDYgMCAuMzEtLjEwNC42MTktLjEwNC4zMS0uMTAzLjgyNS0uMjA3IDEuMTM1LS4zMS43MjItLjIwNyAxLjM0Mi0uNjIgMi4wNjQtLjgyNi43MjMtLjMxIDEuMjQtLjcyMiAxLjc1Ni0xLjAzMi4xMDMtLjEwMy4zMDktLjIwNy40MTItLjMxLjYyLS40MTMuNzIzLTEuMjM4LjIwNy0xLjg1OC0uNDEzLS40MTMtMS4xMzYtLjYyLTEuNzU2LS4zMS0uMTAzLjEwMy0uMjA1LjEwNC0uNDEyLjIwNy0uNDEzLjIwNi0xLjAzMi40MTMtMS40NDUuNjE5LS42Mi4xMDMtMS4xMzUuMzEtMS43NTQuNDE0LS4zMSAwLS42Mi4xMDItLjkzLjEwMmgtMi41OGMtLjEwMyAwLS4zMS4wMDEtLjQxNC0uMTAyLTEuMjM5LS4yMDYtMi41OC0uNjItMy44MTgtMS4xMzctMS4yMzktLjYxOS0yLjQ3OC0xLjM0LTMuNTEtMi4zNzNhMTUuODk0IDE1Ljg5NCAwIDAgMS0yLjg5LTMuNTFjLS44MjYtMS4zNDEtMS4yNC0yLjg5LTEuNDQ2LTQuMzM1LS4xMDMtLjgyNi0uMjA3LTEuNTUtLjEwMy0yLjM3NXYtMS4yMzljMC0uNDEzLjEwMy0uODI1LjIwNy0xLjIzOC42MTktMy40MDYgMi4yNy02LjcxIDQuODUxLTkuMTg3LjcyMy0uNzIzIDEuMzQyLTEuMjM4IDIuMTY4LTEuNzU0LjgyNi0uNjIgMS41NDctMS4wMzIgMi4zNzMtMS4zNDIuODI2LS4zMSAxLjc1Ni0uNzIzIDIuNTgyLS45My45My0uMjA2IDEuODU4LS40MTQgMi42ODQtLjQxNC40MTMgMCAuOTI5LS4xMDEgMS4zNDItLjEwMWgxLjIzOGMxLjAzMi4xMDMgMi4wNjUuMjA1IDIuOTk0LjQxMiAxLjk2MS40MTMgMy44MiAxLjEzNSA1LjY3OCAyLjE2OCAzLjYxMyAyLjA2NCA2LjcwOCA1LjE2IDguNTY2IDguODc3LjkzIDEuODU4IDEuNTQ4IDMuODIgMS45NjEgNS45ODguMTAzLjYyLjEwNCAxLjAzLjIwNyAxLjU0N3YyLjc4N2MwIC42Mi0uMTAzIDEuMTM2LS4xMDMgMS43NTYtLjEwNC42Mi0uMTAyIDEuMTM0LS4yMDUgMS43NTQtLjEwNC42MTktLjIwOCAxLjEzNi0uMzExIDEuNzU1LS4yMDYgMS4xMzYtLjcyMiAyLjE2OC0xLjAzMSAzLjMwMy0uODI2IDIuMTY4LTEuOTYzIDQuMjMyLTMuMzA1IDUuOTg2LTIuNjg0IDMuNzE3LTYuNTAyIDYuODE1LTEwLjYzIDguNzc2LTIuMTY5LjkyOS00LjMzNyAxLjc1NS02LjYwOCAyLjA2NGExOS4wMDMgMTkuMDAzIDAgMCAxLTMuNDA3LjMwOWgtMS43NTVjLS42MiAwLTEuMjM4LjAwMi0xLjg1OC0uMTAyLTIuNDc3LS4yMDYtNC44NS0uNzI0LTcuMjI0LTEuMzQzLTIuMzc1LS43MjMtNC42NDctMS41NDgtNi44MTUtMi42ODQtNC4zMzUtMi4yNy04LjE1My01LjU3My0xMS4yNS05LjI4OS0xLjQ0NS0xLjk2MS0yLjg5Mi00LjAyNy00LjAyNy02LjA5Mi0xLjEzNi0yLjA2NC0xLjk2MS00LjQzOC0yLjU4LTYuNzA5LS43MjMtMi4yNy0xLjAzMi00LjY0NS0xLjEzNS03LjAydi0zLjYxM2MwLTEuMTM1LjEwMi0yLjM3Mi4zMDktMy42MS4xMDMtMS4yNC4zMDktMi4zNzYuNjE5LTMuNjE0LjIwNi0xLjIzOS42Mi0yLjM3NS45My0zLjYxNC43MjItMi4zNzQgMS40NDQtNC42NDQgMi40NzYtNi44MTIgMi4wNjQtNC4zMzUgNC42NDUtOC4xNTUgNy43NDItMTEuMjUyYTI0Ljg2IDI0Ljg2IDAgMCAxIDIuNDc5LTIuMTY4Yy4zMS0uMzEgMS4xMzUtMS4wMzMgMi4wNjQtMS41NDlzMS44NTgtMS4xMzYgMi44OS0xLjU0OWMuNDE0LS4yMDYuOTMtLjQxMyAxLjQ0Ni0uNzIyLjIwNi0uMTAzLjQxMS0uMjA2LjgyNC0uMzA5LjIwNy0uMTAzLjQxNC0uMjA3LjgyNi0uMzEgMS4wMzMtLjQxMyAyLjA2Ni0uODI1IDMuMDk4LTEuMTM1LjIwNy0uMTAzLjYyLS4xMDQuODI2LS4yMDcuMjA3LS4xMDMuNjE4LS4xMDIuODI0LS4yMDUuNjItLjEwMyAxLjAzMy0uMjA4IDEuNTUtLjQxNC4yMDYtLjEwNC42MTktLjEwNC44MjUtLjIwNy4yMDcgMCAuNjItLjEwMi44MjctLjEwMi4yMDYgMCAuNjItLjEwMy44MjYtLjEwM2wuNDEyLS4xMDQuNDEyLS4xMDNjLjIwNiAwIC42Mi0uMTA0LjgyNi0uMTA0LjMxIDAgLjYyLS4xMDQuOTMtLjEwNC4yMDYgMCAuNzIxLS4xMDEuOTI4LS4xMDEuMjA2IDAgLjMxMSAwIC42Mi0uMTA0aC43MjNjLjMxIDAgLjYxOCAwIC45MjgtLjEwM2g0LjY0N2MyLjA2NC4xMDMgNC4xMjguMzEgNS45ODYuNzIzIDMuODIuNzIyIDcuNjM4IDEuOTYxIDEwLjk0MSAzLjYxMyAzLjMwNCAxLjU0OCA2LjQgMy42MTEgOC44NzcgNS43OC4xMDQuMTAyLjMxMS4yMDcuNDE0LjQxMy4xMDQuMTAzLjMxLjIwNi40MTIuNDEyLjMxLjIwNy42Mi42Mi45My44MjYuMzEuMjA3LjYyLjYyLjkzLjgyNy4yMDYuMzEuNjE4LjYxOC44MjQuOTI3IDEuMTM2IDEuMTM2IDIuMTY5IDIuMzc1IDMuMDk4IDMuNTFhNDEuNDIyIDQxLjQyMiAwIDAgMSA0LjQ0IDcuMDJjLjEwMi4xMDMuMS4yMDcuMjA0LjQxNC4xMDMuMTAzLjEwNC4yMDUuMjA3LjQxMi4xMDMuMjA2LjIwNi42Mi40MTIuODI2LjEwNC4yMDYuMjA4LjYyLjMxLjgyNi4xMDQuMjA3LjIwOC42Mi4zMTEuODI2LjQxMyAxLjAzMy44MjYgMi4wNjQgMS4xMzUgMy4wOTYuNjIgMS41NDguOTI5IDIuOTkzIDEuMjM5IDQuMTMuMTAzLjQxMi42Mi44MjUgMS4wMzMuODI1LjYxOSAwIC45MjctLjQxNC45MjctMS4wMzMtLjMxLTEuNzU1LS4zMDgtMy4xOTgtLjQxMi00Ljk1My0uMjA2LTIuMTY4LS42MTktNC42NDctMS4yMzgtNy40MzQtLjYyLTIuNzg3LTEuODYtNS42NzctMy4zMDUtOC44NzctMS41NDgtMy4wOTYtMy41MDktNi40LTYuMDktOS4zOTQtMS4wMzItMS4yMzktMi4xNjctMi4zNzMtMy4zMDItMy42MTIgMS44NTgtNy4xMjItMi4xNjgtMTMuNDItMi4xNjgtMTMuNDItNi45MTYtLjQxMi0xMS4yNTMgMi4xNjgtMTIuODAxIDMuMzAzLS4yMDYtLjEwMy0uNjE4LS4yMDUtLjgyNC0uMzA4LTEuMTM2LS40MTMtMi4zNzUtLjkzLTMuNjEzLTEuMzQyLTEuMjQtLjMxLTIuNDc4LS44MjctMy43MTctMS4wMzMtMS4yMzktLjMxLTIuNTgtLjYyLTQuMDI2LS44MjctLjIwNiAwLS40MTMtLjEwMy0uNzIyLS4xMDNDNzcuODMzIDQuMTI4IDY5LjE2MiAwIDY5LjE2MiAweiIvPjwvc3ZnPgo=",
          aws: "data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTI4IDEyOCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KCTxwYXRoIGZpbGw9IiMyNTJmM2UiIGQ9Ik0zNi4zNzkgNTMuNjRjMCAxLjU2LjE2OCAyLjgyNS40NjUgMy43NS4zMzYuOTI2Ljc1OCAxLjkzOCAxLjM0NyAzLjAzMi4yMDcuMzM2LjI5My42NzIuMjkzLjk2OSAwIC40MTgtLjI1NC44NC0uOCAxLjI2MWwtMi42NTMgMS43N2MtLjM3OS4yNS0uNzU4LjM3OS0xLjA5My4zNzktLjQyMiAwLS44NDQtLjIxMS0xLjI2Ni0uNTlhMTMuMjggMTMuMjggMCAwIDEtMS41MTYtMS45OCAzNC4xNTMgMzQuMTUzIDAgMCAxLTEuMzA0LTIuNDg1Yy0zLjI4MiAzLjg3NS03LjQxIDUuODEzLTEyLjM4IDUuODEzLTMuNTM1IDAtNi4zNTUtMS4wMTItOC40MjEtMy4wMzItMi4wNjMtMi4wMjMtMy4xMTQtNC43MTgtMy4xMTQtOC4wODYgMC0zLjU3OCAxLjI2Mi02LjQ4NCAzLjgzMy04LjY3MSAyLjU2Ni0yLjE5MiA1Ljk3Ni0zLjI4NiAxMC4zMTYtMy4yODYgMS40MyAwIDIuOTAyLjEyNSA0LjQ2LjMzNiAxLjU2LjIxMSAzLjE2MS41NDcgNC44NDUuOTI2di0zLjA3NGMwLTMuMi0uNjc2LTUuNDMtMS45OC02LjczNEMyNi4wNjEgMzIuNjMzIDIzLjc4OCAzMiAyMC41NDYgMzJjLTEuNDczIDAtMi45ODguMTY4LTQuNTQ3LjU0N2EzMy40MTYgMzMuNDE2IDAgMCAwLTQuNTQ3IDEuNDMzYy0uNjc2LjI5My0xLjE4LjQ2MS0xLjQ3My41NDctLjI5Ni4wODItLjUwNy4xMjUtLjY3NS4xMjUtLjU5IDAtLjg4My0uNDIyLS44ODMtMS4zMDR2LTIuMDYzYzAtLjY3Ni4wODItMS4xOC4yOTMtMS40NzYuMjEtLjI5My41OS0uNTg2IDEuMTgtLjg4MyAxLjQ3Mi0uNzU4IDMuMjQyLTEuMzkgNS4zMDQtMS44OTUgMi4wNjMtLjU0NyA0LjI1NC0uOCA2LjU3LS44IDUuMDA4IDAgOC42NzIgMS4xMzYgMTEuMDMyIDMuNDEgMi4zMTYgMi4yNzMgMy40OTIgNS43MjYgMy40OTIgMTAuMzU5djEzLjY0Wm0tMTcuMDk0IDYuNDAzYzEuMzg3IDAgMi44Mi0uMjU0IDQuMzM2LS43NTggMS41MTYtLjUwOCAyLjg2My0xLjQzMyA0LTIuNjk1LjY3Mi0uOCAxLjE4LTEuNjg0IDEuNDMtMi42OTUuMjU0LTEuMDEyLjQyMi0yLjIzLjQyMi0zLjY2NXYtMS43NjVhMzQuNDAxIDM0LjQwMSAwIDAgMC0zLjg3MS0uNzE5IDMxLjgxNiAzMS44MTYgMCAwIDAtMy45NjEtLjI1Yy0yLjgyIDAtNC44ODMuNTQ3LTYuMjc0IDEuNjg0LTEuMzg3IDEuMTM2LTIuMDYyIDIuNzM0LTIuMDYyIDQuODQgMCAxLjk4LjUwNCAzLjQ1MyAxLjU1OCA0LjQ2NCAxLjAxMiAxLjA1MSAyLjQ4NSAxLjU1OSA0LjQyMiAxLjU1OVptMzMuODA5IDQuNTQ3Yy0uNzU4IDAtMS4yNjItLjEyNS0xLjU5OC0uNDIyLS4zNC0uMjU0LS42MzMtLjg0LS44ODctMS42NEw0MC43MTUgMjkuOThjLS4yNS0uODQzLS4zOC0xLjM5LS4zOC0xLjY4NyAwLS42NzIuMzM3LTEuMDUgMS4wMTMtMS4wNWg0LjEyNWMuOCAwIDEuMzQ3LjEyNCAxLjY0NC40MjEuMzM2LjI1LjU5Ljg0Ljg0IDEuNjRsNy4wNzQgMjcuODc2IDYuNTctMjcuODc1Yy4yMDgtLjg0LjQ2Mi0xLjM5Ljc5Ny0xLjY0LjM0LS4yNTUuOTMtLjQyMyAxLjY4OC0uNDIzaDMuMzY3Yy44IDAgMS4zNDguMTI1IDEuNjg0LjQyMi4zMzYuMjUuNjMzLjg0LjggMS42NGw2LjY1MyAyOC4yMTIgNy4yODUtMjguMjExYy4yNS0uODQuNTQ3LTEuMzkuODQtMS42NC4zMzYtLjI1NS44ODctLjQyMyAxLjY0NC0uNDIzaDMuOTE0Yy42NzYgMCAxLjA1NS4zMzYgMS4wNTUgMS4wNTEgMCAuMjEtLjA0My40MjItLjA4Ni42NzYtLjA0My4yNTQtLjEyNS41OS0uMjkzIDEuMDVMODAuODAxIDYyLjU3Yy0uMjU0Ljg0LS41NDcgMS4zODctLjg4NyAxLjY0LS4zMzYuMjU1LS44ODMuNDIzLTEuNTk4LjQyM2gtMy42MmMtLjgwMSAwLTEuMzQ4LS4xMy0xLjY4NC0uNDIyLS4zNC0uMjk3LS42MzMtLjg0NC0uODAxLTEuNjg0bC02LjUyNy0yNy4xNi02LjQ4NSAyNy4xMTdjLS4yMS44NDQtLjQ2IDEuMzkxLS44IDEuNjg0LS4zMzcuMjk3LS45MjYuNDIyLTEuNjg0LjQyMlptNTQuMTA1IDEuMTM3Yy0yLjE4NyAwLTQuMzc5LS4yNTQtNi40ODQtLjc1OC0yLjEwNi0uNTA0LTMuNzQ2LTEuMDU1LTQuODQtMS42ODQtLjY3Ni0uMzc5LTEuMTM3LS44LTEuMzA1LTEuMThhMi45MTkgMi45MTkgMCAwIDEtLjI1NC0xLjE4di0yLjE0OGMwLS44ODIuMzM2LTEuMzA0Ljk3LTEuMzA0LjI1IDAgLjUwMy4wNDMuNzU3LjEyOS4yNS4wODIuNjI5LjI1IDEuMDUuNDE4YTIzLjEwMiAyMy4xMDIgMCAwIDAgNC42MzQgMS40NzZjMS42ODMuMzM2IDMuMzI0LjUwNCA1LjAxMS41MDQgMi42NTMgMCA0LjcxNS0uNDY1IDYuMTQ1LTEuMzkgMS40MzMtLjkyNiAyLjE5MS0yLjI3NCAyLjE5MS00IDAtMS4xOC0uMzc5LTIuMTQ1LTEuMTM2LTIuOTQ2LS43NTgtLjgtMi4xOTItMS41MTYtNC4yNTQtMi4xOTFsLTYuMTA2LTEuODk1Yy0zLjA3NC0uOTY5LTUuMzQ4LTIuMzk4LTYuNzM0LTQuMjkzLTEuMzktMS44NTUtMi4xMDYtMy45MTgtMi4xMDYtNi4xMDUgMC0xLjc3LjM4LTMuMzI4IDEuMTM3LTQuNjc2YTEwLjgyOSAxMC44MjkgMCAwIDEgMy4wMzEtMy40NTNjMS4yNjItLjk2NSAyLjY5Ni0xLjY4NCA0LjM4LTIuMTg4IDEuNjgzLS41MDQgMy40NTItLjcxNSA1LjMwNC0uNzE1LjkyNiAwIDEuODk0LjA0MyAyLjgyLjE2OC45NjkuMTI1IDEuODUyLjI5MyAyLjczOC40NjEuODQuMjExIDEuNjQxLjQyMiAyLjM5OS42NzYuNzU4LjI1NCAxLjM0OC41MDQgMS43Ny43NTguNTkuMzM2IDEuMDExLjY3MiAxLjI2MSAxLjA1LjI1NC4zNC4zNzkuODAyLjM3OSAxLjM5MXYxLjk4YzAgLjg4NC0uMzM2IDEuMzQ4LS45NjkgMS4zNDgtLjMzNiAwLS44ODMtLjE3MS0xLjU5Ny0uNTA3LTIuNDAzLTEuMDk0LTUuMDk4LTEuNjQxLTguMDg2LTEuNjQxLTIuMzk5IDAtNC4yOTMuMzc5LTUuNTk4IDEuMTgtMS4zMDkuNzk3LTEuOTggMi4wMi0xLjk4IDMuNzQ2IDAgMS4xOC40MjEgMi4xOTEgMS4yNjEgMi45ODguODQ0LjggMi40MDMgMS42MDIgNC42MzMgMi4zMTZsNS45OCAxLjg5NWMzLjAzMi45NjkgNS4yMiAyLjMxNiA2LjUyNCA0LjA0MyAxLjMwNSAxLjcyNyAxLjkzOCAzLjcwNyAxLjkzOCA1Ljg5NSAwIDEuODEyLS4zOCAzLjQ1My0xLjA5NCA0Ljg4Mi0uNzU4IDEuNDM0LTEuNzcgMi42OTYtMy4wNzQgMy43MDctMS4zMDUgMS4wNTEtMi44NjQgMS44MDktNC42NzIgMi4zNi0xLjg5NS41ODYtMy44NzUuODgzLTYuMDI0Ljg4M1ptMCAwIi8+Cgk8cGF0aCBmaWxsPSIjZjkwIiBkPSJNMTE4IDczLjM0OGMtNC40MzIuMDYzLTkuNjY0IDEuMDUyLTEzLjYyMSAzLjgzMi0xLjIyMy44ODMtMS4wMTIgMi4wNjIuMzM2IDEuODk0IDQuNTA4LS41NDcgMTQuNDQtMS43MjYgMTYuMjEuNTQ3IDEuNzcgMi4yMy0xLjk3NiAxMS42Mi0zLjY2MyAxNS43OS0uNTA0IDEuMjYuNTkgMS43NjkgMS43MjYuOCA3LjQxLTYuMjMxIDkuMzQ4LTE5LjI0MiA3LjgzMi0yMS4xMzctLjc1Ny0uOTI1LTQuMzg4LTEuNzktOC44Mi0xLjcyNnpNMS42MyA3NS44NTljLS45MjcuMTE2LTEuMzQ3IDEuMjM2LS4zNjggMi4xMjEgMTYuNTA4IDE0LjkwMiAzOC4zNTkgMjMuODcyIDYyLjYxMyAyMy44NzIgMTcuMzA1IDAgMzcuNDMtNS40MyA1MS4yODEtMTUuNjYgMi4yNzMtMS42ODguMjk3LTQuMjU0LTIuMDItMy4yMDQtMTUuNTM0IDYuNTctMzIuNDIxIDkuNzctNDcuNzg4IDkuNzctMjIuNzc4IDAtNDQuOC02LjI3My02Mi42NTMtMTYuNjMzLS4zOS0uMjMxLS43NTUtLjMwNC0xLjA2NC0uMjY2eiIvPgo8L3N2Zz4=",
          azure:
            "data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTI4IDEyOCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImF6dXJlLW9yaWdpbmFsLWEiIHgxPSI2MC45MTkiIHkxPSI5LjYwMiIgeDI9IjE4LjY2NyIgeTI9IjEzNC40MjMiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBzdG9wLWNvbG9yPSIjMTE0QThCIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDY2OUJDIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9ImF6dXJlLW9yaWdpbmFsLWIiIHgxPSI3NC4xMTciIHkxPSI2Ny43NzIiIHgyPSI2NC4zNDQiIHkyPSI3MS4wNzYiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBzdG9wLW9wYWNpdHk9Ii4zIi8+PHN0b3Agb2Zmc2V0PSIuMDcxIiBzdG9wLW9wYWNpdHk9Ii4yIi8+PHN0b3Agb2Zmc2V0PSIuMzIxIiBzdG9wLW9wYWNpdHk9Ii4xIi8+PHN0b3Agb2Zmc2V0PSIuNjIzIiBzdG9wLW9wYWNpdHk9Ii4wNSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1vcGFjaXR5PSIwIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9ImF6dXJlLW9yaWdpbmFsLWMiIHgxPSI2OC43NDIiIHkxPSI1Ljk2MSIgeDI9IjExNS4xMjIiIHkyPSIxMjkuNTI1IiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agc3RvcC1jb2xvcj0iIzNDQ0JGNCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzI4OTJERiIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGQ9Ik00Ni4wOS4wMDJoNDAuNjg1TDQ0LjU0MSAxMjUuMTM3YTYuNDg1IDYuNDg1IDAgMDEtNi4xNDYgNC40MTNINi43MzNhNi40ODIgNi40ODIgMCAwMS01LjI2Mi0yLjY5OSA2LjQ3NCA2LjQ3NCAwIDAxLS44NzYtNS44NDhMMzkuOTQ0IDQuNDE0QTYuNDg4IDYuNDg4IDAgMDE0Ni4wOSAweiIgZmlsbD0idXJsKCNhenVyZS1vcmlnaW5hbC1hKSIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoLjU4NyA0LjQ2OCkgc2NhbGUoLjkxOTA0KSIvPjxwYXRoIGQ9Ik05Ny4yOCA4MS42MDdIMzcuOTg3YTIuNzQzIDIuNzQzIDAgMDAtMS44NzQgNC43NTFsMzguMSAzNS41NjJhNS45OTEgNS45OTEgMCAwMDQuMDg3IDEuNjFoMzMuNTc0eiIgZmlsbD0iIzAwNzhkNCIvPjxwYXRoIGQ9Ik00Ni4wOS4wMDJBNi40MzQgNi40MzQgMCAwMDM5LjkzIDQuNUwuNjQ0IDEyMC44OTdhNi40NjkgNi40NjkgMCAwMDYuMTA2IDguNjUzaDMyLjQ4YTYuOTQyIDYuOTQyIDAgMDA1LjMyOC00LjUzMWw3LjgzNC0yMy4wODkgMjcuOTg1IDI2LjEwMWE2LjYxOCA2LjYxOCAwIDAwNC4xNjUgMS41MTloMzYuMzk2bC0xNS45NjMtNDUuNjE2LTQ2LjUzMy4wMTFMODYuOTIyLjAwMnoiIGZpbGw9InVybCgjYXp1cmUtb3JpZ2luYWwtYikiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC41ODcgNC40NjgpIHNjYWxlKC45MTkwNCkiLz48cGF0aCBkPSJNOTguMDU1IDQuNDA4QTYuNDc2IDYuNDc2IDAgMDA5MS45MTcuMDAySDQ2LjU3NWE2LjQ3OCA2LjQ3OCAwIDAxNi4xMzcgNC40MDZsMzkuMzUgMTE2LjU5NGE2LjQ3NiA2LjQ3NiAwIDAxLTYuMTM3IDguNTVoNDUuMzQ0YTYuNDggNi40OCAwIDAwNi4xMzYtOC41NXoiIGZpbGw9InVybCgjYXp1cmUtb3JpZ2luYWwtYykiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC41ODcgNC40NjgpIHNjYWxlKC45MTkwNCkiLz48L3N2Zz4K",
          gcp: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjZWE0NTM1IiBkPSJNODAuNiA0MC4zaC40bC0uMi0uMiAxNC0xNHYtLjNjLTExLjgtMTAuNC0yOC4xLTE0LTQzLjItOS41QzM2LjUgMjAuOCAyNC45IDMyLjggMjAuNyA0OGMuMi0uMS41LS4yLjgtLjIgNS4yLTMuNCAxMS40LTUuNCAxNy45LTUuNCAyLjIgMCA0LjMuMiA2LjQuNi4xLS4xLjItLjEuMy0uMSA5LTkuOSAyNC4yLTExLjEgMzQuNi0yLjZoLS4xeiIvPjxwYXRoIGZpbGw9IiM1NTdlYmYiIGQ9Ik0xMDguMSA0Ny44Yy0yLjMtOC41LTcuMS0xNi4yLTEzLjgtMjIuMUw4MCAzOS45YzYgNC45IDkuNSAxMi4zIDkuMyAyMHYyLjVjMTYuOSAwIDE2LjkgMjUuMiAwIDI1LjJINjMuOXYyMGgtLjFsLjEuMmgyNS40YzE0LjYuMSAyNy41LTkuMyAzMS44LTIzLjEgNC4zLTEzLjgtMS0yOC44LTEzLTM2Ljl6Ii8+PHBhdGggZmlsbD0iIzM2YTg1MiIgZD0iTTM5IDEwNy45aDI2LjNWODcuN0gzOWMtMS45IDAtMy43LS40LTUuNC0xLjFsLTE1LjIgMTQuNnYuMmM2IDQuMyAxMy4yIDYuNiAyMC43IDYuNnoiLz48cGF0aCBmaWxsPSIjZjliYzE1IiBkPSJNNDAuMiA0MS45Yy0xNC45LjEtMjguMSA5LjMtMzIuOSAyMi44LTQuOCAxMy42IDAgMjguNSAxMS44IDM3LjNsMTUuNi0xNC45Yy04LjYtMy43LTEwLjYtMTQuNS00LTIwLjggNi42LTYuNCAxNy44LTQuNCAyMS43IDMuOEw2OCA1NS4yQzYxLjQgNDYuOSA1MS4xIDQyIDQwLjIgNDIuMXoiLz48L3N2Zz4=",
          cloudflare:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjRjM4MDIwIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+Q2xvdWRmbGFyZTwvdGl0bGU+PHBhdGggZD0iTTE2LjUwODggMTYuODQ0N2MuMTQ3NS0uNTA2OC4wOTA4LS45NzA3LS4xNTUzLTEuMzE1NC0uMjI0Ni0uMzE2NC0uNjA0NS0uNDk5LTEuMDYxNS0uNTIwNWwtOC42NTkyLS4xMTIzYS4xNTU5LjE1NTkgMCAwIDEtLjEzMzMtLjA3MTNjLS4wMjgzLS4wNDItLjAzNTEtLjA5ODYtLjAyMS0uMTU1My4wMjc4LS4wODQuMTEyMy0uMTQ4NC4yMDM2LS4xNTYybDguNzM1OS0uMTEyM2MxLjAzNTEtLjA0ODkgMi4xNjAxLS44ODY4IDIuNTUzNy0xLjkxMzZsLjQ5OS0xLjMwMTNjLjAyMTUtLjA1NjEuMDI5My0uMTEyOC4wMTQ3LS4xNjgtLjU2MjUtMi41NDYzLTIuODM1LTQuNDQ1My01LjU0OTktNC40NDUzLTIuNTAzOSAwLTQuNjI4NCAxLjYxNzctNS4zODc2IDMuODYxNC0uNDkyNy0uMzY1OC0xLjExODctLjU2MjUtMS43OTQtLjQ5OS0xLjIwMjYuMTE5LTIuMTY2NSAxLjA4My0yLjI4NjEgMi4yODU2LS4wMjgzLjMxLS4wMDY5LjYxMjguMDYzNS44OTRDMS41NjgzIDEzLjE3MSAwIDE0Ljc3NTQgMCAxNi43NTJjMCAuMTc0OC4wMTQyLjM1MTUuMDM1Mi41MjczLjAxNDEuMDgzLjA4NDQuMTQ3NS4xNjg5LjE0NzVoMTUuOTgxNGMuMDkwOSAwIC4xNzU4LS4wNjQ1LjIwMzItLjE1NTNsLjEyLS40MjY4em0yLjc1NjgtNS41NjM0Yy0uMDc3MSAwLS4xNjExIDAtLjIzODMuMDExMi0uMDU2NiAwLS4xMDU0LjA0MTUtLjEyNy4wOTc2bC0uMzM3OCAxLjE3NDRjLS4xNDc1LjUwNjgtLjA5MTguOTcwNy4xNTQzIDEuMzE2NC4yMjU2LjMxNjQuNjA1NS40OTggMS4wNjI1LjUxOTVsMS44NDM3LjExMzNjLjA1NTcgMCAuMTA1NS4wMjYzLjEzMjkuMDcwMy4wMjgzLjA0My4wMzUxLjEwNzQuMDIxNC4xNTYyLS4wMjgzLjA4NC0uMTEzMi4xNDg1LS4yMDQuMTU1M2wtMS45MjEuMTEyM2MtMS4wNDEuMDQ4OC0yLjE1ODIuODg2Ny0yLjU1MjcgMS45MTRsLS4xNDA2LjM1ODVjLS4wMjgzLjA3MTMuMDIxNS4xNDE2LjA5ODYuMTQxNmg2LjU5NzdjLjA3NzEgMCAuMTQ3NC0uMDQ4OS4xNjktLjEyNi4xMTIyLS40MDgyLjE3NTctLjgzNy4xNzU3LTEuMjgwMyAwLTIuNjAyNS0yLjEyNS00LjcyNy00LjczNDQtNC43MjciLz48L3N2Zz4=",
          prometheus:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjZTc1MjI1IiBkPSJNNjQuMTI1LjUxQzk5LjIyOS41MTcgMTI4LjA0NSAyOS4xMzMgMTI4IDYzLjk1MWMtLjA0NSAzNS4zNDItMjguNzQyIDYzLjU2NC02NC42MDggNjMuNTM5QzI4LjMyNSAxMjcuNDY2LS4wMjUgOTguODE4IDAgNjMuNDM0LjAyMyAyOC44MzQgMjguODk4LjUwMyA2NC4xMjUuNTFaTTQ0LjcyIDIyLjc5M2MuODAzIDMuOTYuMDI1IDcuNjU1LTEuMTY3IDExLjI4OS0uODIzIDIuNTE1LTEuOTYyIDQuOTQtMi42NDIgNy40OTItMS4xMjIgNC4yMDMtMi4zOTEgOC40My0yLjg1OSAxMi43MjYtLjY3MSA2LjE4MSAxLjc1OCAxMS42MjUgNS45MTQgMTcuMDRMMjQuODYgNjcuMzE4Yy4wMzMuNjAyIDAgLjgzLjA2NSAxLjAyNCAxLjgxMSA1LjMyIDQuOTk4IDkuODAyIDguNTcgMTQuMDMuMzc3LjQ0NiAxLjIzNy42NzQgMS44NzcuNjc0IDE5LjA1LjAzOCAzOC4xMDEuMDM0IDU3LjE1Mi4wMDkuNTkgMCAxLjM4MS0uMTEgMS43NDEtLjQ5IDQuMDg0LTQuMjk0IDcuMjA1LTkuMTg1IDkuMTYtMTUuMzQybC0yMC4yMjggMy45NjJjMS4zMzYtMi42MTggMi44NTUtNC45MTYgMy43MzMtNy40NDMgMi45OTQtOC42NDMgMS43NTItMTYuOTk4LTIuNTQ1LTI0Ljg4LTMuNDQ5LTYuMzI0LTYuNjMxLTEyLjYyLTQuOTEtMjAuMjQzLTMuNjQyIDMuNi01LjA0MyA4LjE3OS01LjkzMiAxMi44OTgtLjg3MiA0LjY1LTEuMzg5IDkuMzY0LTIuMDY1IDE0LjA4My0uMDk4LS4xNDMtLjIyLS4yNS0uMjQyLS4zNzNhMTMuOTY0IDEzLjk2NCAwIDAgMS0uMTc2LTEuNDljLS40MTMtNy43MjYtMS45Mi0xNS4xNy01LjEwNi0yMi4yOC0xLjg3My00LjE4Mi0zLjk0MS04LjQ2Mi0yLjAwOC0xMy40NTYtMS4zMDcuNjkzLTIuNDkgMS4zNzctMy4zMzggMi4zNTYtMi41MjcgMi45Mi0zLjU3MyA2LjQyOC0zLjg0MiAxMC4yNjktLjIzMSAzLjI4Mi0uNTQ2IDYuNTc5LTEuMTU2IDkuODA2LS42NCAzLjM5Mi0xLjY1IDYuNzE0LTMuOTMyIDkuODMxLS45MTgtNi42NTYtMS4wMi0xMy4yNDQtNi45NTYtMTcuNDdaTTkzLjg0MiA4OC44OEgzNC4wODh2MTAuMzhoNTkuNzU0Wm0tNDcuOTA0IDE1Ljc0NmMtLjA0OSA4LjY0MiA4Ljc1MyAxNS4wODEgMTkuNjMzIDE0LjYxNCA5LjAyLS4zODkgMTYuOTk5LTcuNDg0IDE2LjMxNS0xNC42MTR6bTAgMCIvPjwvc3ZnPgo=",
          opentelemetry:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij4KICA8cGF0aCBmaWxsPSIjZjVhODAwIiBkPSJNNjcuNjQ4IDY5Ljc5N2MtNS4yNDYgNS4yNS01LjI0NiAxMy43NTggMCAxOS4wMDggNS4yNSA1LjI0NiAxMy43NTggNS4yNDYgMTkuMDA0IDAgNS4yNS01LjI1IDUuMjUtMTMuNzU4IDAtMTkuMDA4LTUuMjQ2LTUuMjQ2LTEzLjc1NC01LjI0Ni0xOS4wMDQgMFptMTQuMjA3IDE0LjIxOWE2LjY0OSA2LjY0OSAwIDAgMS05LjQxIDAgNi42NSA2LjY1IDAgMCAxIDAtOS40MDcgNi42NDkgNi42NDkgMCAwIDEgOS40MSAwYzIuNTk4IDIuNTg2IDIuNTk4IDYuODA5IDAgOS40MDdaTTg2LjQzIDMuNjcybC04LjIzNSA4LjIzNGE0LjE3IDQuMTcgMCAwIDAgMCA1Ljg3NWwzMi4xNDkgMzIuMTQ5YTQuMTcgNC4xNyAwIDAgMCA1Ljg3NSAwbDguMjM0LTguMjM1YzEuNjEtMS42MSAxLjYxLTQuMjYxIDAtNS44N0w5Mi4yOSAzLjY3MWE0LjE1OSA0LjE1OSAwIDAgMC01Ljg2IDBaTTI4LjczOCAxMDguODk1YTMuNzYzIDMuNzYzIDAgMCAwIDAtNS4zMWwtNC4xODMtNC4xODdhMy43NjggMy43NjggMCAwIDAtNS4zMTMgMGwtOC42NDQgOC42NDktLjAxNi4wMTItMi4zNzEtMi4zNzVjLTEuMzEzLTEuMzEzLTMuNDUtMS4zMTMtNC43NSAwLTEuMzEzIDEuMzEyLTEuMzEzIDMuNDQ5IDAgNC43NWwxNC4yNDYgMTQuMjQyYTMuMzUzIDMuMzUzIDAgMCAwIDQuNzQ2IDBjMS4zLTEuMzEzIDEuMzEzLTMuNDUgMC00Ljc0NmwtMi4zNzUtMi4zNzUuMDE2LS4wMTJabTAgMCIvPgogIDxwYXRoIGZpbGw9IiM0MjVjYzciIGQ9Ik03Mi4yOTcgMjcuMzEzIDU0LjAwNCA0NS42MDVjLTEuNjI1IDEuNjI1LTEuNjI1IDQuMzAxIDAgNS45MjZMNjUuMyA2Mi44MjRjNy45ODQtNS43NDYgMTkuMTgtNS4wMzUgMjYuMzYzIDIuMTUzbDkuMTQ4LTkuMTQ5YzEuNjIyLTEuNjI1IDEuNjIyLTQuMjk3IDAtNS45MjJMNzguMjIgMjcuMzEzYTQuMTg1IDQuMTg1IDAgMCAwLTUuOTIyIDBaTTYwLjU1IDY3LjU4NWwtNi42NzItNi42NzJjLTEuNTYzLTEuNTYyLTQuMTI1LTEuNTYyLTUuNjg0IDBsLTIzLjUzIDIzLjU0YTQuMDM2IDQuMDM2IDAgMCAwIDAgNS42ODdsMTMuMzMxIDEzLjMzMmE0LjAzNiA0LjAzNiAwIDAgMCA1LjY4OCAwbDE1LjEzMi0xNS4xNTdjLTMuMTk5LTYuNjA5LTIuNjI1LTE0LjU5MyAxLjczNS0yMC43M1ptMCAwIi8+Cjwvc3ZnPgo=",
          pagerduty:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMDZBQzM4IiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+UGFnZXJEdXR5PC90aXRsZT48cGF0aCBkPSJNMTYuOTY1IDEuMThDMTUuMDg1LjE2NCAxMy43NjkgMCAxMC42ODMgMEgzLjczdjE0LjU1aDYuOTI2YzIuNzQzIDAgNC44LS4xNjQgNi42MS0xLjM3IDEuOTc1LTEuMzAzIDMuMDA0LTMuNDg0IDMuMDA0LTYuMDA3IDAtMi43MTYtMS4yNjItNC44OTYtMy4zMDUtNS45OTR6bS01LjUgMTAuMzI2aC00LjIxVjMuMTEzbDMuOTc3LS4wMjdjMy42Mi0uMDI4IDUuNDMgMS4yMzQgNS40MyA0LjEyOCAwIDMuMTEzLTIuMjQ4IDQuMjkyLTUuMTk3IDQuMjkyek0zLjczIDE3LjYxaDMuNTI1VjI0SDMuNzNaIi8+PC9zdmc+",
          nginx:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBkPSJNMjQuNSA1MC41Yy0xLjUgMC0yLjUgMS4yLTIuNSAyLjd2MTQuMWwtMTUuOS0xNmMtLjgtLjgtMi4yLTEtMy4yLS42UzEgNTIuMSAxIDUzLjJ2MjAuN2MwIDEuNSAxLjUgMi43IDMgMi43czMtMS4yIDMtMi43VjU5LjhsMTYuMSAxNmMuNS41IDEuMi44IDEuOS44LjMgMCAuNC0uMS43LS4yIDEtLjQgMS4zLTEuNCAxLjMtMi41VjUzLjNjMC0xLjUtMS0yLjgtMi41LTIuOHptMTkuNyAxMS44Yy0xLjQgMC0yLjcgMS40LTIuNyAyLjhzMS4zIDIuOCAyLjcgMi44bDYuNi40LTEuNSAzLjdoLTguNWwtNC4yLTcuOSA0LjMtOC4xSDUwbDIuMSA0aDUuNUw1NCA1Mi4xbC0uOC0xLjFIMzcuNmwtLjcgMS4yTDMxIDYyLjVsLS43IDEuMy43IDEuMyA1LjggMTAuMy44IDEuNmgxNS4xbC43LTEuNyA0LjMtOSAxLjktNC4zaC00LjRsLTExIC4zek02NSA1MC41Yy0xLjQgMC0zIDEuMy0zIDIuN1Y2MGg2di02LjdjMC0xLjUtMS42LTIuOC0zLTIuOHptMzAuNC4zYy0xLS40LTIuNC0uMi0zLjEuNkw3NiA2Ny40VjUzLjNjMC0xLjUtMS0yLjctMi41LTIuN1M3MSA1MS44IDcxIDUzLjNWNzRjMCAxLjEuNyAyLjEgMS43IDIuNS4zLjEuNy4yIDEgLjIuNyAwIDEuNi0uMyAyLjEtLjhsMTYuMi0xNlY3NGMwIDEuNSAxIDIuNyAyLjUgMi43Uzk3IDc1LjUgOTcgNzRWNTMuM2MwLTEuMS0uNi0yLjEtMS42LTIuNXptMjEuOCAxMi44bDguNC04LjRjMS4xLTEuMSAxLjEtMi44IDAtMy44LTEuMS0xLjEtMi44LTEuMS0zLjggMGwtOC40IDguNC04LjQtOC40Yy0xLjEtMS4xLTIuOC0xLjEtMy44IDAtMS4xIDEuMS0xLjEgMi44IDAgMy44bDguNCA4LjQtOC40IDguNGMtMS4xIDEuMS0xLjEgMi44IDAgMy44LjUuNSAxLjIuOCAxLjkuOHMxLjQtLjMgMS45LS44bDguNC04LjQgOC40IDguNGMuNS41IDEuMi44IDEuOS44czEuNC0uMyAxLjktLjhjMS4xLTEuMSAxLjEtMi44IDAtMy44bC04LjQtOC40ek02MiA3My45YzAgMS40IDEuNSAyLjcgMyAyLjcgMS40IDAgMy0xLjMgMy0yLjdWNjJoLTZ2MTEuOXoiIGZpbGw9IiMwOTAiLz48L3N2Zz4=",
          ansible:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjMUExOTE4IiBkPSJNMTI2IDY0YzAgMzQuMi0yNy44IDYyLTYyIDYyUzIgOTguMiAyIDY0IDI5LjggMiA2NCAyczYyIDI3LjggNjIgNjIiLz48cGF0aCBmaWxsPSIjRkZGIiBkPSJNNjUgMzkuOWwxNiAzOS42LTI0LjEtMTkuMUw2NSAzOS45em0yOC41IDQ4LjdMNjguOSAyOS4yYy0uNy0xLjctMi4xLTIuNi0zLjgtMi42LTEuNyAwLTMuMi45LTMuOSAyLjZMMzQgOTQuM2g5LjNMNTQgNjcuNWwzMiAyNS45YzEuMyAxIDIuMiAxLjUgMy40IDEuNSAyLjQgMCA0LjUtMS44IDQuNS00LjQuMS0uNS0uMS0xLjItLjQtMS45eiIvPjwvc3ZnPgo=",
          pytorch:
            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjggMTI4Ij48cGF0aCBmaWxsPSIjRUU0QzJDIiBkPSJNMTAwLjEgMzguM2wtOS4yIDkuMmMxNS4xIDE1LjEgMTUuMSAzOS40IDAgNTQuMy0xNS4xIDE1LjEtMzkuNCAxNS4xLTU0LjMgMC0xNS4xLTE1LjEtMTUuMS0zOS40IDAtNTQuM2wyNC0yNCAzLjQtMy40VjJMMjcuOCAzOC4yQzcuNyA1OC4zIDcuNyA5MC44IDI3LjggMTExczUyLjYgMjAuMSA3Mi40IDBjMjAuMS0yMC4yIDIwLjEtNTIuNS0uMS03Mi43eiIvPjxjaXJjbGUgZmlsbD0iI0VFNEMyQyIgdHJhbnNmb3JtPSJyb3RhdGUoLTg4LjkzOSA4Mi4wNjkgMjkuMzk4KSBzY2FsZSguOTk5OTcpIiBjeD0iODIuMSIgY3k9IjI5LjQiIHI9IjYuNyIvPjwvc3ZnPgo=",
          claude:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjRDk3NzU3IiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+Q2xhdWRlPC90aXRsZT48cGF0aCBkPSJtNC43MTQ0IDE1Ljk1NTUgNC43MTc0LTIuNjQ3MS4wNzktLjIzMDctLjA3OS0uMTI3NWgtLjIzMDdsLS43ODkzLS4wNDg2LTIuNjk1Ni0uMDcyOS0yLjMzNzUtLjA5NzEtMi4yNjQ2LS4xMjE0LS41NzA3LS4xMjE1LS41MzQzLS43MDQyLjA1NDYtLjM1MjIuNDc5Ny0uMzIxOC42ODYuMDYwOCAxLjUxNzkuMTAzMiAyLjI3NjcuMTU3OCAxLjY1MTQuMDk3MiAyLjQ0NjguMjU1aC4zODg2bC4wNTQ2LS4xNTc5LS4xMzM2LS4wOTcxLS4xMDMyLS4wOTcyTDYuOTczIDkuODM1NmwtMi41NS0xLjY4NzktMS4zMzU2LS45NzE0LS43MjI1LS40OTE4LS4zNjQzLS40NjE0LS4xNTc4LTEuMDA3OC42NTU3LS43MjI1Ljg4MDMuMDYwNy4yMjQ2LjA2MDcuODkyNS42ODYgMS45MDY0IDEuNDc1NCAyLjQ4OTMgMS44MzM2LjM2NDMuMzAzNS4xNDU3LS4xMDMyLjAxODItLjA3MjgtLjE2NC0uMjczMy0xLjM1MzktMi40NDY3LTEuNDQ1LTIuNDg5My0uNjQzNS0xLjAzMi0uMTctLjYxOTRjLS4wNjA3LS4yNTUtLjEwMzItLjQ2NzQtLjEwMzItLjcyODVMNi4yODcuMTMzNSA2LjY5OTcgMGwuOTk1Ny4xMzM2LjQxOS4zNjQyLjYxOTIgMS40MTQ3IDEuMDAxOCAyLjIyODIgMS41NTQzIDMuMDI5Ni40NTUzLjg5ODUuMjQyOS44MzE4LjA5MS4yNTVoLjE1Nzl2LS4xNDU3bC4xMjc1LTEuNzA2LjIzNjgtMi4wOTQ3LjIzMDctMi42OTU3LjA3ODktLjc1ODkuMzc2NC0uOTEwNy43NDY4LS40OTE4LjU4MjguMjc5My40Nzk3LjY4Ni0uMDY2OC40NDMzLS4yODUzIDEuODUxNy0uNTU4NiAyLjkwMjEtLjM2NDMgMS45NDI5aC4yMTI1bC4yNDI5LS4yNDI5Ljk4MzUtMS4zMDUzIDEuNjUxNC0yLjA2NDMuNzI4Ni0uODE5Ni44NS0uOTA0Ni41NDY0LS40MzExaDEuMDMyMWwuNzU5IDEuMTI5My0uMzQgMS4xNjU3LTEuMDYyNSAxLjM0NzgtLjg4MDQgMS4xNDE0LTEuMjYyOCAxLjctLjc4OTMgMS4zNi4wNzI5LjEwOTMuMTg4Mi0uMDE4MyAyLjg1MzUtLjYwNyAxLjU0MjEtLjI3OTQgMS44Mzk2LS4zMTU3LjgzMTguMzg4Ni4wOTEuMzk0Ni0uMzI3OC44MDc1LTEuOTY3LjQ4NTctMi4zMDcyLjQ2MTQtMy40MzY0LjgxMzYtLjA0MjUuMDMwNC4wNDg2LjA2MDcgMS41NDgyLjE0NTcuNjYxOC4wMzY0aDEuNjIxbDMuMDE3NS4yMjQ3Ljc4OTIuNTIyLjQ3MzYuNjM3Ni0uMDc5LjQ4NTctMS4yMTQyLjYxOTMtMS42MzkzLS4zODg2LTMuODI1LS45MTA3LTEuMzExMy0uMzI3OWgtLjE4MjJ2LjEwOTNsMS4wOTI5IDEuMDY4NiAyLjAwMzUgMS44MDkyIDIuNTA3NSAyLjMzMTQuMTI3NS41NzY4LS4zMjE4LjQ1NTQtLjM0LS4wNDg2LTIuMjAzOS0xLjY1NzUtLjg1LS43NDY4LTEuOTI0Ni0xLjYyMWgtLjEyNzV2LjE3bC40NDMyLjY0OTYgMi4zNDM2IDMuNTIxNC4xMjE0IDEuMDgwNy0uMTcuMzUyMS0uNjA3MS4yMTI1LS42Njc5LS4xMjE0LTEuMzcyMS0xLjkyNDZMMTQuMzggMTcuOTU5bC0xLjE0MTQtMS45NDI4LS4xMzk3LjA3OS0uNjc0IDcuMjU1Mi0uMzE1Ni4zNzAzLS43Mjg2LjI3OTMtLjYwNzEtLjQ2MTQtLjMyMTgtLjc0NjguMzIxOC0xLjQ3NTMuMzg4Ni0xLjkyNDYuMzE1Ny0xLjUzLjI4NTMtMS45MDA0LjE3LS42MzE0LS4wMTIxLS4wNDI1LS4xMzk3LjAxODItMS40MzI4IDEuOTY3Mi0yLjE3OTYgMi45NDQ2LTEuNzI0MyAxLjg0NTYtLjQxMjguMTY0LS43MTY0LS4zNzA0LjA2NjctLjY2MTguNDAwOC0uNTg4OSAyLjM4Ni0zLjAzNTcgMS40Mzg5LTEuODgyLjkyOS0xLjA4NjgtLjAwNjItLjE1NzloLS4wNTQ2bC02LjMzODUgNC4xMTY0LTEuMTI5My4xNDU3LS40ODU3LS40NTU0LjA2MDgtLjc0NjcuMjMwNy0uMjQyOSAxLjkwNjQtMS4zMTE0WiIvPjwvc3ZnPg==",
          langchain:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMUMzQzNDIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+TGFuZ0NoYWluPC90aXRsZT48cGF0aCBkPSJNMTMuNzk2IDBhNi45MyA2LjkzIDAgMCAwLTQuOTEgMi4wMTlMNS40NTEgNS40NTVsMy4yNzMgMy4yNyAzLjQzMi0zLjQzMmEyLjI4NCAyLjI4NCAwIDAgMSAzLjI3NyAwIDIuMjggMi4yOCAwIDAgMSAwIDMuMjc1TDEyIDEyLjAwMWwzLjI3MyAzLjI3MyAzLjQzMy0zLjQzNWMyLjY5Mi0yLjY5MiAyLjY5Mi03LjEyNyAwLTkuODJBNi45MiA2LjkyIDAgMCAwIDEzLjc5NiAwbS01LjA3IDguNzI4LTMuNDMzIDMuNDM0Yy0yLjY5MiAyLjY5My0yLjY5MiA3LjEyNiAwIDkuODE5QTYuOTIgNi45MiAwIDAgMCAxMC4yMDMgMjRhNi45MyA2LjkzIDAgMCAwIDQuOTExLTIuMDJsMy40MzItMy40MzItMy4yNzEtMy4yNzItMy40MzMgMy40MzNhMi4yODQgMi4yODQgMCAwIDEtMy4yNzcgMCAyLjI4IDIuMjggMCAwIDEgMC0zLjI3NkwxMiAxMnoiLz48L3N2Zz4=",
          anthropic:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMTgxODFCIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+QW50aHJvcGljPC90aXRsZT48cGF0aCBkPSJNMTcuMzA0MSAzLjU0MWgtMy42NzE4bDYuNjk2IDE2LjkxOEgyNFptLTEwLjYwODIgMEwwIDIwLjQ1OWgzLjc0NDJsMS4zNjkzLTMuNTUyN2g3LjAwNTJsMS4zNjkzIDMuNTUyOGgzLjc0NDJMMTAuNTM2MyAzLjU0MDlabS0uMzcxMiAxMC4yMjMyIDIuMjkxNC01Ljk0NTYgMi4yOTE0IDUuOTQ1NloiLz48L3N2Zz4=",
          mcp: "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMTgxODFCIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+TW9kZWwgQ29udGV4dCBQcm90b2NvbDwvdGl0bGU+PHBhdGggZD0iTTEzLjg1IDBhNC4xNiA0LjE2IDAgMCAwLTIuOTUgMS4yMTdMMS40NTYgMTAuNjZhLjgzNS44MzUgMCAwIDAgMCAxLjE4LjgzNS44MzUgMCAwIDAgMS4xOCAwbDkuNDQyLTkuNDQyYTIuNDkgMi40OSAwIDAgMSAzLjU0MSAwIDIuNDkgMi40OSAwIDAgMSAwIDMuNTQxTDguNTkgMTIuOTdsLS4xLjFhLjgzNS44MzUgMCAwIDAgMCAxLjE4LjgzNS44MzUgMCAwIDAgMS4xOCAwbC4xLS4wOTggNy4wMy03LjAzNGEyLjQ5IDIuNDkgMCAwIDEgMy41NDIgMGwuMDQ5LjA1YTIuNDkgMi40OSAwIDAgMSAwIDMuNTRsLTguNTQgOC41NGExLjk2IDEuOTYgMCAwIDAgMCAyLjc1NWwxLjc1MyAxLjc1M2EuODM1LjgzNSAwIDAgMCAxLjE4IDAgLjgzNS44MzUgMCAwIDAgMC0xLjE4bC0xLjc1My0xLjc1M2EuMjY2LjI2NiAwIDAgMSAwLS4zOTRsOC41NC04LjU0YTQuMTg1IDQuMTg1IDAgMCAwIDAtNS45bC0uMDUtLjA1YTQuMTYgNC4xNiAwIDAgMC0yLjk1LTEuMjE4Yy0uMiAwLS40MDEuMDItLjYuMDQ4YTQuMTcgNC4xNyAwIDAgMC0xLjE3LTMuNTUyQTQuMTYgNC4xNiAwIDAgMCAxMy44NSAwbTAgMy4zMzNhLjg0Ljg0IDAgMCAwLS41OS4yNDVMNi4yNzUgMTAuNTZhNC4xODYgNC4xODYgMCAwIDAgMCA1LjkwMiA0LjE4NiA0LjE4NiAwIDAgMCA1LjkwMiAwTDE5LjE2IDkuNDhhLjgzNS44MzUgMCAwIDAgMC0xLjE4LjgzNS44MzUgMCAwIDAtMS4xOCAwbC02Ljk4NSA2Ljk4NGEyLjQ5IDIuNDkgMCAwIDEtMy41NCAwIDIuNDkgMi40OSAwIDAgMSAwLTMuNTRsNi45ODMtNi45ODVhLjgzNS44MzUgMCAwIDAgMC0xLjE4Ljg0Ljg0IDAgMCAwLS41OS0uMjQ1Ii8+PC9zdmc+",
          langgraph:
            "data:image/svg+xml;base64,PHN2ZyBoZWlnaHQ9IjFlbSIgc3R5bGU9ImZsZXg6bm9uZTtsaW5lLWhlaWdodDoxIiB2aWV3Qm94PSIwIDAgMjQgMjQiIHdpZHRoPSIxZW0iIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHRpdGxlPkxhbmdHcmFwaDwvdGl0bGU+PHBhdGggY2xpcC1ydWxlPSJldmVub2RkIiBkPSJNNi4wOTkgNkgxNy45QzIxLjI2NCA2IDI0IDguNjkyIDI0IDEycy0yLjczNiA2LTYuMDk5IDZINi4xQzIuNzM2IDE4IDAgMTUuMzA4IDAgMTJzMi43MzYtNiA2LjA5OS02em01LjQxOSA5LjNjLjE0OC4xNTQuMzY3LjE0Ni41NjEuMTA2bC4wMDIuMDAxYy4wOS0uMDcyLS4wMzgtLjE2My0uMTYtLjI1LS4wNzQtLjA1Mi0uMTQ1LS4xMDItLjE2Ni0uMTQ3LjA2OC0uMDgtLjEzMy0uMjY1LS4yODktLjQwOGExLjUyIDEuNTIgMCAwMS0uMTUtLjE0OGMtLjExLS4xMTktLjE1NS0uMjY4LS4yLS40MTgtLjAzLS4xLS4wNi0uMi0uMTEtLjI5Mi0uMzA0LS42OTQtLjY1My0xLjM4My0xLjE0My0xLjk3LS4zMTUtLjM5LS42NzQtLjc0LTEuMDMzLTEuMDlhMTkuMzg0IDE5LjM4NCAwIDAxLS42ODMtLjY4OGMtLjIyNi0uMjI5LS4zNjItLjUxMS0uNDk5LS43OTQtLjExNC0uMjM2LS4yMjgtLjQ3My0uMzk2LS42OC0uNTA3LS43MzUtMi4xMDctLjkzNi0yLjM0Mi4xMDQgMCAuMDMyLS4wMS4wNTItLjAzOS4wNzMtLjEzLjA5NC0uMjQ1LjItLjM0Mi4zMjctLjIzOC4zMjYtLjI3NC44NzcuMDIyIDEuMTdsLjAwMS0uMDE5Yy4wMS0uMTQ3LjAyLS4yODYuMTM5LS4zOTEuMjI4LjE5My41NzYuMjYyLjg0MS4xMTcuMzIuNDUuNDIyLjk5NS41MjUgMS41NC4wODUuNDU2LjE3LjkxMi4zODIgMS4zMTZsLjAxNC4wMjJjLjEyNC4yMDMuMjUuNDEuNDEuNTg3LjA1OS4wODkuMTc4LjE4NC4yOTcuMjc5LjE1Ny4xMjUuMzE0LjI1LjMyOS4zNTl2LjE0M2MtLjAwMS4yODUtLjAwMi41OC4xODQuODEzLjEwMy4yMDUtLjE1LjQxLS4zNTIuMzg1LS4xMTIuMDE1LS4yMzMtLjAxNC0uMzU0LS4wNDItLjE2NS0uMDQtLjMyOS0uMDc4LS40NjItLjAwMy0uMDM4LjA0LS4wOTEuMDQtLjE0NS4wNDItLjA2NC4wMDItLjEyOS4wMDQtLjE2Ny4wNy0uMDA4LjAxOS0uMDI2LjA0LS4wNDUuMDYzLS4wNDIuMDUtLjA4Ny4xMDUtLjAzMy4xNDZsLjAxNS0uMDFjLjA4Mi0uMDYyLjE2LS4xMi4yNy0uMDg0LS4wMTQuMDguMDM5LjEwMi4wOTIuMTIzbC4wMjcuMDEyYS4zNDQuMzQ0IDAgMDEtLjAwOC4wNTZjLS4wMDkuMDQ1LS4wMTcuMDg4LjAxOC4xMjdhLjU5OC41OTggMCAwMC4wNDYtLjA1NGMuMDM3LS4wNDYuMDczLS4wOTIuMTM5LS4xMS4xNDQuMTkuMjg5LjExMS40NzEuMDEzLjIwNi0uMTExLjQ1OS0uMjQ4LjgxLS4wNTUtLjEzNS0uMDA2LS4yNTUuMDEtLjM0NS4xMi0uMDIzLjAyNC0uMDQyLjA1Mi0uMDAyLjA4NC4yMDctLjEzMi4yOTQtLjA4NS4zNzUtLjA0LjA2LjAzMi4xMTUuMDYzLjIxMi4wMjRsLjA3LS4wMzZjLjE1NS0uMDgzLjMxNC0uMTY2LjQ5OS0uMTM3LS4xMzkuMDM5LS4xODguMTI1LS4yNDIuMjE4LS4wMjYuMDQ3LS4wNTQuMDk1LS4wOTQuMTQtLjAyMS4wMjEtLjAzLjA0Ni0uMDA3LjA4LjI5LS4wMjMuNC0uMDk1LjU0OC0uMTkyLjA3LS4wNDYuMTUtLjA5OS4yNjEtLjE1NC4xMjQtLjA3NS4yNDgtLjAyNy4zNjguMDIuMTMuMDUuMjU1LjA5OC4zNzEtLjAxNC4wMzctLjAzMy4wODMtLjAzNC4xMjktLjAzNC4wMTYgMCAuMDMzIDAgLjA1LS4wMDItLjAzNy0uMTktLjI0LS4xODgtLjQ0OC0uMTg2LS4yNC4wMDMtLjQ4My4wMDYtLjQ3NS0uMjg5LjIyMi0uMTQ5LjIyNC0uNDA3LjIyNi0uNjUxIDAtLjA2IDAtLjExNy4wMDUtLjE3My4xNjMuMDkuMzM2LjE2LjUwOC4yMjkuMTYyLjA2NS4zMjMuMTMuNDc0LjIxLjE1OC4yNS40MDQuNTguNzMyLjU1OC4wMDgtLjAyNi4wMTYtLjA0Ny4wMjYtLjA3My4wMTkuMDA0LjAzOS4wMDguMDU5LjAxNC4wODYuMDIuMTc4LjA0NC4yMjMtLjA1NnptNi40MjktMi44MjljLjE5LjE4Ni40NDcuMjkuNzE2LjI5LjI2OSAwIC41MjYtLjEwNC43MTYtLjI5YS45OC45OCAwIDAwLjI5Ny0uNy45OC45OCAwIDAwLS4yOTctLjcgMS4wMjQgMS4wMjQgMCAwMC0xLjA4LS4yMjRsLS41OC0uODMxLS40MDUuMjcyLjU4My44MzVhLjk3OC45NzggMCAwMC4wNSAxLjM0OHptLTEuODE3LTIuNjlhMS4wMyAxLjAzIDAgMDAxLjA1Ni0uMDk1Ljk5MS45OTEgMCAwMC4zNjMtLjUwNy45Ny45NyAwIDAwLS4wMTYtLjYyLjk5NC45OTQgMCAwMC0uMzktLjQ4OCAxLjAyOCAxLjAyOCAwIDAwLTEuMjk4LjE0Ljk4Ny45ODcgMCAwMC0uMjYzLjg1Ni45OC45OCAwIDAwLjE4Ny40MmMuMDk1LjEyNS4yMTguMjI1LjM2LjI5NHptMCA1Ljc1MmExLjAzMiAxLjAzMiAwIDAwMS4wNTYtLjA5NS45OTEuOTkxIDAgMDAuMzYzLS41MDcuOTcuOTcgMCAwMC0uMDE2LS42Mi45OTQuOTk0IDAgMDAtLjM5LS40ODggMS4wMjcgMS4wMjcgMCAwMC0xLjI5OC4xNC45ODYuOTg2IDAgMDAtLjI2My44NTYuOTguOTggMCAwMC4xODcuNDJjLjA5NS4xMjUuMjE4LjIyNS4zNi4yOTR6bS45My0zLjUxNnYtLjQ5MmgtMS41NWEuOTc3Ljk3NyAwIDAwLS4yMTctLjQwNGwuNTg0LS44NDctLjQyNS0uMjc2LS41ODMuODQ3YTEuMDIzIDEuMDIzIDAgMDAtMS4wNDcuMjMuOTczLjk3MyAwIDAwLS4yOTYuNjk2YzAgLjI2MS4xMDcuNTEyLjI5Ni42OTZhMS4wMjMgMS4wMjMgMCAwMDEuMDQ3LjIzbC41ODMuODQ3LjQyLS4yNzYtLjU3OS0uODQ3YS45NzcuOTc3IDAgMDAuMjE3LS40MDRoMS41NXoiIGZpbGw9IiMxQzNDM0MiIGZpbGwtcnVsZT0iZXZlbm9kZCI+PC9wYXRoPjwvc3ZnPg==",
          pydantic:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjRTkyMDYzIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+UHlkYW50aWM8L3RpdGxlPjxwYXRoIGQ9Im0yMy44MjYgMTcuMzE2LTQuMjMtNS44NjYtNi44NDctOS40OTZjLS4zNDgtLjQ4LTEuMTUxLS40OC0xLjQ5NyAwbC02Ljg0NSA5LjQ5NC00LjIzMyA1Ljg2OGEuOTI1LjkyNSAwIDAgMCAuNDYgMS40MTdsMTEuMDc4IDMuNjI2aC4wMDJhLjkyLjkyIDAgMCAwIC41NzIgMGguMDAybDExLjA3Ny0zLjYyNmMuMjgtLjA5Mi41LS4zMS41OS0uNTkyYS45MTYuOTE2IDAgMCAwLS4xMy0uODI1aC4wMDJaTTEyLjAwMSA0LjA3bDQuNDQgNi4xNTgtNC4xNTItMS4zNmMtLjAzMi0uMDEtLjA2Ni0uMDA4LS4wOTgtLjAxNmEuOC44IDAgMCAwLS4wOTYtLjAxNmMtLjAzMi0uMDA0LS4wNjItLjAxNi0uMDk0LS4wMTZzLS4wNjIuMDEyLS4wOTQuMDE2YS43NC43NCAwIDAgMC0uMDk2LjAxNmMtLjAzMi4wMDYtLjA2Ni4wMDYtLjA5Ni4wMTZMNy41OSAxMC4yMjFsLS4wMjYuMDA4IDQuNDQtNi4xNThoLS4wMDJabS02LjI3MyA4LjcgNC44MzQtMS41ODMuNTE2LS4xNjh2OS4xOUwyLjQxIDE3LjM3MmwzLjMxNy00LjZabTcuMTk3IDcuNDM3VjExLjAybDUuMzUgMS43NTIgMy4zMTYgNC41OTgtOC42NjYgMi44MzhaIi8+PC9zdmc+",
          openai:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjMTBBMzdGIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+T3BlbkFJPC90aXRsZT48cGF0aCBkPSJNMjIuMjgxOSA5LjgyMTFhNS45ODQ3IDUuOTg0NyAwIDAgMC0uNTE1Ny00LjkxMDggNi4wNDYyIDYuMDQ2MiAwIDAgMC02LjUwOTgtMi45QTYuMDY1MSA2LjA2NTEgMCAwIDAgNC45ODA3IDQuMTgxOGE1Ljk4NDcgNS45ODQ3IDAgMCAwLTMuOTk3NyAyLjkgNi4wNDYyIDYuMDQ2MiAwIDAgMCAuNzQyNyA3LjA5NjYgNS45OCA1Ljk4IDAgMCAwIC41MTEgNC45MTA3IDYuMDUxIDYuMDUxIDAgMCAwIDYuNTE0NiAyLjkwMDFBNS45ODQ3IDUuOTg0NyAwIDAgMCAxMy4yNTk5IDI0YTYuMDU1NyA2LjA1NTcgMCAwIDAgNS43NzE4LTQuMjA1OCA1Ljk4OTQgNS45ODk0IDAgMCAwIDMuOTk3Ny0yLjkwMDEgNi4wNTU3IDYuMDU1NyAwIDAgMC0uNzQ3NS03LjA3Mjl6bS05LjAyMiAxMi42MDgxYTQuNDc1NSA0LjQ3NTUgMCAwIDEtMi44NzY0LTEuMDQwOGwuMTQxOS0uMDgwNCA0Ljc3ODMtMi43NTgyYS43OTQ4Ljc5NDggMCAwIDAgLjM5MjctLjY4MTN2LTYuNzM2OWwyLjAyIDEuMTY4NmEuMDcxLjA3MSAwIDAgMSAuMDM4LjA1MnY1LjU4MjZhNC41MDQgNC41MDQgMCAwIDEtNC40OTQ1IDQuNDk0NHptLTkuNjYwNy00LjEyNTRhNC40NzA4IDQuNDcwOCAwIDAgMS0uNTM0Ni0zLjAxMzdsLjE0Mi4wODUyIDQuNzgzIDIuNzU4MmEuNzcxMi43NzEyIDAgMCAwIC43ODA2IDBsNS44NDI4LTMuMzY4NXYyLjMzMjRhLjA4MDQuMDgwNCAwIDAgMS0uMDMzMi4wNjE1TDkuNzQgMTkuOTUwMmE0LjQ5OTIgNC40OTkyIDAgMCAxLTYuMTQwOC0xLjY0NjR6TTIuMzQwOCA3Ljg5NTZhNC40ODUgNC40ODUgMCAwIDEgMi4zNjU1LTEuOTcyOFYxMS42YS43NjY0Ljc2NjQgMCAwIDAgLjM4NzkuNjc2NWw1LjgxNDQgMy4zNTQzLTIuMDIwMSAxLjE2ODVhLjA3NTcuMDc1NyAwIDAgMS0uMDcxIDBsLTQuODMwMy0yLjc4NjVBNC41MDQgNC41MDQgMCAwIDEgMi4zNDA4IDcuODcyem0xNi41OTYzIDMuODU1OEwxMy4xMDM4IDguMzY0IDE1LjExOTIgNy4yYS4wNzU3LjA3NTcgMCAwIDEgLjA3MSAwbDQuODMwMyAyLjc5MTNhNC40OTQ0IDQuNDk0NCAwIDAgMS0uNjc2NSA4LjEwNDJ2LTUuNjc3MmEuNzkuNzkgMCAwIDAtLjQwNy0uNjY3em0yLjAxMDctMy4wMjMxbC0uMTQyLS4wODUyLTQuNzczNS0yLjc4MThhLjc3NTkuNzc1OSAwIDAgMC0uNzg1NCAwTDkuNDA5IDkuMjI5N1Y2Ljg5NzRhLjA2NjIuMDY2MiAwIDAgMSAuMDI4NC0uMDYxNWw0LjgzMDMtMi43ODY2YTQuNDk5MiA0LjQ5OTIgMCAwIDEgNi42ODAyIDQuNjZ6TTguMzA2NSAxMi44NjNsLTIuMDItMS4xNjM4YS4wODA0LjA4MDQgMCAwIDEtLjAzOC0uMDU2N1Y2LjA3NDJhNC40OTkyIDQuNDk5MiAwIDAgMSA3LjM3NTctMy40NTM3bC0uMTQyLjA4MDVMOC43MDQgNS40NTlhLjc5NDguNzk0OCAwIDAgMC0uMzkyNy42ODEzem0xLjA5NzYtMi4zNjU0bDIuNjAyLTEuNDk5OCAyLjYwNjkgMS40OTk4djIuOTk5NGwtMi41OTc0IDEuNDk5Ny0yLjYwNjctMS40OTk3WiIvPjwvc3ZnPg==",
          huggingface:
            "data:image/svg+xml;base64,PHN2ZyBmaWxsPSIjRkZEMjFFIiByb2xlPSJpbWciIHZpZXdCb3g9IjAgMCAyNCAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48dGl0bGU+SHVnZ2luZyBGYWNlPC90aXRsZT48cGF0aCBkPSJNMTIuMDI1IDEuMTNjLTUuNzcgMC0xMC40NDkgNC42NDctMTAuNDQ5IDEwLjM3OCAwIDEuMTEyLjE3OCAyLjE4MS41MDMgMy4xODUuMDY0LS4yMjIuMjAzLS40NDQuNDE2LS41NzdhLjk2Ljk2IDAgMCAxIC41MjQtLjE1Yy4yOTMgMCAuNTg0LjEyNC44NC4yODQuMjc4LjE3My40OC40MDguNzEuNjk0LjIyNi4yODIuNDU4LjYxMS42ODQuOTUxdi0uMDE0Yy4wMTctLjMyNC4xMDYtLjYyMi4yNjQtLjg3NHMuNDAzLS40ODcuNzYyLS41NDNjLjMtLjA0Ny41OTYuMDYuNzg3LjIwM3MuMzEuMzEzLjQuNDY3Yy4xNS4yNTcuMjEyLjQ2OC4yMzMuNTQyLjAxLjAyNi42NTMgMS41NTIgMS42NTcgMi41NC42MTYuNjA1IDEuMDEgMS4yMjMgMS4wODIgMS45MTIuMDU1LjUzNy0uMDk2IDEuMDU5LS4zOCAxLjU3Mi42MzcuMTIxIDEuMjk0LjE4NyAxLjk2Ny4xODcuNjU3IDAgMS4yOTgtLjA2MyAxLjkyMS0uMTc4LS4yODctLjUxNy0uNDQtMS4wNDEtLjM4NC0xLjU4MS4wNy0uNjkuNDY1LTEuMzA3IDEuMDgxLTEuOTEzIDEuMDA0LS45ODcgMS42NDctMi41MTMgMS42NTctMi41MzkuMDIxLS4wNzQuMDgzLS4yODUuMjMzLS41NDIuMDktLjE1NC4yMDgtLjMyMy40LS40NjdhMS4wOCAxLjA4IDAgMCAxIC43ODctLjIwM2MuMzU5LjA1Ni42MDQuMjkuNzYyLjU0M3MuMjQ3LjU1LjI2NS44NzR2LjAxNWMuMjI1LS4zNC40NTctLjY3LjY4My0uOTUyLjIzLS4yODYuNDMyLS41Mi43MS0uNjk0LjI1Ny0uMTYuNTQ3LS4yODQuODQtLjI4NWEuOTcuOTcgMCAwIDEgLjUyNC4xNTFjLjIyOC4xNDMuMzczLjM4OC40My42MjVsLjAwNi4wNGExMC4zIDEwLjMgMCAwIDAgLjUzNC0zLjI3M2MwLTUuNzMxLTQuNjc4LTEwLjM3OC0xMC40NDktMTAuMzc4TTguMzI3IDYuNTgzYTEuNSAxLjUgMCAwIDEgLjcxMy4xNzQgMS40ODcgMS40ODcgMCAwIDEgLjYxNyAyLjAxM2MtLjE4My4zNDMtLjc2Mi0uMjE0LTEuMTAyLS4wOTQtLjM4LjEzNC0uNTMyLjkxNC0uOTE3LjcxYTEuNDg3IDEuNDg3IDAgMCAxIC42OS0yLjgwM203LjQ4NiAwYTEuNDg3IDEuNDg3IDAgMCAxIC42ODkgMi44MDNjLS4zODUuMjA0LS41MzYtLjU3Ni0uOTE2LS43MS0uMzQtLjEyLS45Mi40MzctMS4xMDMuMDk0YTEuNDg3IDEuNDg3IDAgMCAxIC42MTctMi4wMTMgMS41IDEuNSAwIDAgMSAuNzEzLS4xNzRtLTEwLjY4IDEuNTVhLjk2Ljk2IDAgMSAxIDAgMS45MjEuOTYuOTYgMCAwIDEgMC0xLjkybTEzLjgzOCAwYS45Ni45NiAwIDEgMSAwIDEuOTIuOTYuOTYgMCAwIDEgMC0xLjkyTTguNDg5IDExLjQ1OGMuNTg4LjAxIDEuOTY1IDEuMTU3IDMuNTcyIDEuMTY0IDEuNjA3LS4wMDcgMi45ODQtMS4xNTUgMy41NzItMS4xNjQuMTk2LS4wMDMuMzA1LjEyLjMwNS40NTQgMCAuODg2LS40MjQgMi4zMjgtMS41NjMgMy4yMDItLjIyLS43NTYtMS4zOTYtMS4zNjYtMS42My0xLjMycS0uMDExLjAwMS0uMDIuMDA2bC0uMDQ0LjAyNi0uMDEuMDA4LS4wMy4wMjRxLS4wMTguMDE3LS4wMzUuMDM2bC0uMDMyLjA0YTEgMSAwIDAgMC0uMDU4LjA5bC0uMDE0LjAyNXEtLjA0OS4wODgtLjExLjE5YTEgMSAwIDAgMS0uMDgzLjExNiAxLjIgMS4yIDAgMCAxLS4xNzMuMThxLS4wMzUuMDI5LS4wNzUuMDU4YTEuMyAxLjMgMCAwIDEtLjI1MS0uMjQzIDEgMSAwIDAgMS0uMDc2LS4xMDdjLS4xMjQtLjE5My0uMTc3LS4zNjMtLjMzNy0uNDQ0LS4wMzQtLjAxNi0uMTA0LS4wMDgtLjIuMDIycS0uMDk0LjAzLS4yMTYuMDg3LS4wNi4wMjgtLjEyNS4wNjNsLS4xMy4wNzRxLS4wNjcuMDQtLjEzNi4wODZhMyAzIDAgMCAwLS4xMzUuMDk2IDMgMyAwIDAgMC0uMjYuMjE5IDIgMiAwIDAgMC0uMTIuMTIxIDIgMiAwIDAgMC0uMTA2LjEyOGwtLjAwMi4wMDJhMiAyIDAgMCAwLS4wOS4xMzJsLS4wMDEuMDAxYTEuMiAxLjIgMCAwIDAtLjEwNS4yMTJxLS4wMTMuMDM2LS4wMjQuMDczYy0xLjEzOS0uODc1LTEuNTYzLTIuMzE3LTEuNTYzLTMuMjAzIDAtLjMzNC4xMDktLjQ1Ny4zMDUtLjQ1NG0uODM2IDEwLjM1NGMuODI0LTEuMTkuNzY2LTIuMDgyLS4zNjUtMy4xOTQtMS4xMy0xLjExMi0xLjc4OS0yLjczOC0xLjc4OS0yLjczOHMtLjI0Ni0uOTQ1LS44MDYtLjg1OC0uOTcgMS40OTkuMjAyIDIuMzYyYzEuMTczLjg2NC0uMjMzIDEuNDUtLjY4NS42NC0uNDUtLjgxMi0xLjY4My0yLjg5Ni0yLjMyMi0zLjI5NXMtMS4wODktLjE3NS0uOTM4LjY0NyAyLjgyMiAyLjgxMyAyLjU2MiAzLjI0NC0xLjE3Ni0uNTA2LTEuMTc2LS41MDYtMi44NjYtMi41NjctMy40OS0xLjg5OC40NzMgMS4yMyAyLjAzNyAyLjE2YzEuNTY0LjkzMiAxLjY4NiAxLjE3OCAxLjQ2NCAxLjUzcy0zLjY3NS0yLjUxMS00LTEuMjk3Yy0uMzIzIDEuMjE0IDMuNTI0IDEuNTY3IDMuMjg3IDIuNDA1LS4yMzguODM5LTIuNzEtMS41ODctMy4yMTYtLjY0Mi0uNTA2Ljk0NiAzLjQ5IDIuMDU2IDMuNTIyIDIuMDY0IDEuMjkuMzMgNC41NjggMS4wMjggNS43MTMtLjYyNG01LjM0OSAwYy0uODI0LTEuMTktLjc2Ni0yLjA4Mi4zNjUtMy4xOTQgMS4xMy0xLjExMiAxLjc4OS0yLjczOCAxLjc4OS0yLjczOHMuMjQ2LS45NDUuODA2LS44NTguOTcgMS40OTktLjIwMiAyLjM2MmMtMS4xNzMuODY0LjIzMyAxLjQ1LjY4NS42NC40NTEtLjgxMiAxLjY4My0yLjg5NiAyLjMyMi0zLjI5NXMxLjA4OS0uMTc1LjkzOC42NDctMi44MjIgMi44MTMtMi41NjIgMy4yNDQgMS4xNzYtLjUwNiAxLjE3Ni0uNTA2IDIuODY2LTIuNTY3IDMuNDktMS44OTgtLjQ3MyAxLjIzLTIuMDM3IDIuMTZjLTEuNTY0LjkzMi0xLjY4NiAxLjE3OC0xLjQ2NCAxLjUzczMuNjc1LTIuNTExIDQtMS4yOTdjLjMyMyAxLjIxNC0zLjUyNCAxLjU2Ny0zLjI4NyAyLjQwNS4yMzguODM5IDIuNzEtMS41ODcgMy4yMTYtLjY0Mi41MDYuOTQ2LTMuNDkgMi4wNTYtMy41MjIgMi4wNjQtMS4yOS4zMy00LjU2OCAxLjAyOC01LjcxMy0uNjI0Ii8+PC9zdmc+",
        };

        const TRACKS = {
          devops: {
            path: "/courses/devops",
            items: [
              { name: "Linux", modules: 22, icon: "tuxPng", active: true, href: "linux-course.html" },
              { name: "Networking", modules: 32, icon: "cisco", href: "linux-course.html" },
              {
                name: "Shell Scripting",
                modules: 16,
                icon: "bash",
                lightMark: true,
                href: "linux-course-v1.html",
              },
              { name: "Docker", modules: 21, icon: "docker", href: "course-complete.html" },
              { name: "Kubernetes", modules: 30, icon: "kubernetes" },
              { name: "Python for DevOps", modules: 31, icon: "python" },
              { name: "Go for DevOps", modules: 30, icon: "go" },
              { name: "Helm", modules: 27, icon: "helm", lightMark: true },
              { name: "Argo CD", modules: 11, icon: "argocd" },
              { name: "Terraform with AWS", modules: 33, icon: "terraform" },
              { name: "Git", modules: 24, icon: "git" },
              { name: "GitHub Actions", modules: 26, icon: "githubactions" },
              {
                name: "Observability Fundamentals",
                modules: 20,
                icon: "grafana",
              },
            ],
          },
          cloud: {
            path: "/courses/cloud",
            items: [
              {
                name: "AWS Solutions Architect",
                modules: 26,
                icon: "aws",
                lightMark: true,
              },
              { name: "Microsoft Azure", modules: 18, icon: "azure" },
              { name: "Google Cloud Platform", modules: 20, icon: "gcp" },
              { name: "Multi-Cloud Terraform", modules: 16, icon: "terraform" },
              {
                name: "Managed Kubernetes (EKS & GKE)",
                modules: 22,
                icon: "kubernetes",
              },
              {
                name: "Cloud Networking & Security",
                modules: 14,
                icon: "cloudflare",
              },
            ],
          },
          sre: {
            path: "/courses/sre",
            items: [
              {
                name: "Prometheus & Alerting",
                modules: 18,
                icon: "prometheus",
              },
              { name: "Grafana Dashboards", modules: 16, icon: "grafana" },
              {
                name: "OpenTelemetry Tracing",
                modules: 14,
                icon: "opentelemetry",
              },
              {
                name: "Incident Response & SLOs",
                modules: 12,
                icon: "pagerduty",
              },
              { name: "Nginx & Load Balancing", modules: 15, icon: "nginx" },
              {
                name: "Ansible Automation",
                modules: 20,
                icon: "ansible",
                lightMark: true,
              },
            ],
          },
          ai: {
            path: "/courses/ai",
            items: [
              { name: "AI Fundamentals", modules: 26, icon: "pytorch" },
              { name: "CCAO-F Exam Prep", modules: 8, icon: "claude" },
              { name: "Claude Code Fundamentals", modules: 20, icon: "claude" },
              { name: "RAG", modules: 16, icon: "langchain", lightMark: true },
              {
                name: "Claude Certified Architect - Foundations (CCAR-F)",
                modules: 8,
                icon: "anthropic",
                lightMark: true,
              },
              {
                name: "Claude Certified Developer - Foundations (CCDV-F)",
                modules: 8,
                icon: "anthropic",
                lightMark: true,
              },
              {
                name: "Claude Certified Architect - Professional (CCAR-P)",
                modules: 8,
                icon: "anthropic",
                lightMark: true,
              },
              {
                name: "AI Forward Deployed Engineer",
                modules: 44,
                icon: "mcp",
                lightMark: true,
              },
              {
                name: "Harness Engineering",
                modules: 41,
                icon: "langgraph",
                lightMark: true,
              },
              {
                name: "Jev - Typed Decisions with AI",
                modules: 15,
                icon: "pydantic",
              },
              { name: "Claude Code Mastery", modules: 88, icon: "claude" },
              { name: "Codex CLI Mastery", modules: 83, icon: "openai" },
              {
                name: "Hermes DevOps Assistant: Zero to Hero",
                modules: 30,
                icon: "huggingface",
              },
            ],
          },
        };

        let activeTab = "devops";

        const renderTab = (tabKey) => {
          const track = TRACKS[tabKey] || TRACKS.devops;
          activeTab = tabKey;
          drop.querySelectorAll(".cm-tab").forEach((tab) => {
            const on = tab.dataset.cmTab === tabKey;
            tab.classList.toggle("active", on);
            tab.setAttribute("aria-selected", on ? "true" : "false");
          });
          cli.textContent = "root@escbash:~# ls " + track.path;
          const frag = document.createDocumentFragment();
          track.items.forEach((c) => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = "cm-card" + (c.active ? " active" : "");
            card.dataset.courseName = c.name;
            if (c.active) card.dataset.courseLive = "true";
            if (c.href) card.dataset.courseHref = c.href;

            const wrap = document.createElement("div");
            wrap.className =
              "cm-logo-wrap" + (c.lightMark ? " is-light-mark" : "");
            const img = document.createElement("img");
            img.className = "cm-logo";
            img.alt = "";
            img.src = ICONS[c.icon];
            wrap.appendChild(img);

            const meta = document.createElement("div");
            meta.className = "cm-meta";
            const title = document.createElement("div");
            title.className = "cm-title";
            title.textContent = c.name.replace(
              /\(([^)]+)\)/g,
              (m, inner) => "(" + inner.replace(/-/g, "\u2011") + ")",
            );
            title.title = c.name;
            const sub = document.createElement("div");
            sub.className = "cm-sub";
            sub.textContent = c.modules + " modules";
            meta.appendChild(title);
            meta.appendChild(sub);

            card.appendChild(wrap);
            card.appendChild(meta);
            frag.appendChild(card);
          });
          grid.replaceChildren(frag);
        };

        const positionPanel = () => {
          if (window.innerWidth <= 768) {
            drop.style.left = "";
            drop.style.width = "";
            return;
          }
          const hRect = headerInner.getBoundingClientRect();
          const bRect = btn.getBoundingClientRect();
          const lastLink = headerInner.querySelector(
            ".nav-links a:last-of-type",
          );
          const lRect = lastLink ? lastLink.getBoundingClientRect() : bRect;
          const maxW = Math.max(320, hRect.width - 24);
          let left = Math.round(bRect.left - hRect.left);
          let width = Math.round(lRect.right - bRect.left);
          if (width < 540) width = Math.min(640, maxW);
          if (left + width > hRect.width - 12)
            left = Math.max(12, Math.round(hRect.width - width - 12));
          drop.style.left = left + "px";
          drop.style.width = width + "px";
        };

        const setOpen = (open) => {
          if (open) {
            if (window.__escbashMegaMenu) window.__escbashMegaMenu.closeAll(drop);
            const uDrop = document.getElementById("userMenuDropdown"),
              uBtn = document.getElementById("userMenuBtn");
            if (uDrop) uDrop.classList.remove("open");
            if (uBtn) uBtn.setAttribute("aria-expanded", "false");
            positionPanel();
          }
          drop.classList.toggle("open", open);
          btn.setAttribute("aria-expanded", open ? "true" : "false");
        };

        const allCoursesHref = (document.body && document.body.dataset.allCoursesHref) || "linux-course.html#topics";
        const goToTopics = () => {
          setOpen(false);
          const topics = document.getElementById("topics");
          if (topics && !allCoursesHref.includes("index.html")) {
            topics.scrollIntoView({ behavior: "smooth", block: "start" });
          } else if (window.__escbashGo) {
            window.__escbashGo(allCoursesHref, { fromMenu: true });
          } else {
            window.location.href = allCoursesHref;
          }
        };

        renderTab("devops");

        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          setOpen(!drop.classList.contains("open"));
        });

        drop.addEventListener("click", (e) => {
          const tab = e.target.closest(".cm-tab");
          if (tab) {
            renderTab(tab.dataset.cmTab);
            return;
          }
          const card = e.target.closest(".cm-card");
          if (card) {
            if (card.dataset.courseHref) {
              setOpen(false);
              if (window.__escbashGo) window.__escbashGo(card.dataset.courseHref, { fromMenu: true });
              else window.location.href = card.dataset.courseHref;
            } else if (card.dataset.courseLive === "true") {
              goToTopics();
            } else {
              setOpen(false);
              if (typeof toast === "function")
                toast(card.dataset.courseName + " course coming soon.");
            }
            return;
          }
          if (e.target.closest("#cmAllLink")) {
            e.preventDefault();
            setOpen(false);
            if (window.__escbashGo) window.__escbashGo("courses.html", { fromMenu: true });
            else window.location.href = "courses.html";
          }
        });

        document.addEventListener("click", (e) => {
          if (
            drop.classList.contains("open") &&
            !drop.contains(e.target) &&
            !btn.contains(e.target)
          ) {
            setOpen(false);
          }
        });

        document.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && drop.classList.contains("open")) {
            setOpen(false);
            btn.focus();
          }
        });

        window.addEventListener("resize", () => {
          if (drop.classList.contains("open")) positionPanel();
        });
      })();


/* Bidirectional viewport scroll reveals (bottom-to-top down, top-to-bottom up) */
      (function () {
        const SHIFT = 28;
        const reduced = () =>
          window.matchMedia &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let rafId = null;

        function updateReveals() {
          rafId = null;
          const vh =
            window.innerHeight || document.documentElement.clientHeight;
          const docH = document.documentElement.scrollHeight;
          const atBottom = window.scrollY + vh >= docH - 36;
          const items = document.querySelectorAll(".fade-up");
          if (reduced()) {
            items.forEach((el) => {
              el.classList.remove("from-top");
              el.classList.add("visible");
            });
            return;
          }
          const enterBottom = vh - 32;
          const enterTop = 32;
          const exitMargin = 24;
          items.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) return;
            const isVisible = el.classList.contains("visible");
            if (isVisible) {
              if (rect.bottom <= -exitMargin) {
                el.classList.remove("visible");
                el.classList.add("from-top");
              } else if (rect.top >= vh + exitMargin) {
                el.classList.remove("visible", "from-top");
              }
            } else {
              const offset = el.classList.contains("from-top") ? -SHIFT : SHIFT;
              const restTop = rect.top - offset;
              const restBottom = rect.bottom - offset;
              const inView = restTop < enterBottom && restBottom > enterTop;
              const bottomFallback = atBottom && restTop <= vh && restBottom > enterTop;
              if (inView || bottomFallback) {
                el.classList.add("visible");
              } else if (restBottom <= -exitMargin) {
                el.classList.add("from-top");
              } else if (restTop >= vh + exitMargin) {
                el.classList.remove("from-top");
              }
            }
          });
        }

        function schedule() {
          if (rafId !== null) return;
          rafId = requestAnimationFrame(updateReveals);
        }

        window.__refreshReveals = function (immediate) {
          if (immediate) updateReveals();
          else schedule();
        };

        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule, { passive: true });
        window.addEventListener("pageshow", () => window.__refreshReveals(true));

        if ("IntersectionObserver" in window) {
          const io = new IntersectionObserver(schedule, {
            threshold: [0, 0.05],
          });
          window.__observeReveals = () => {
          if (document.body && document.body.dataset.revealGrid === "true") {
            document.querySelectorAll(".grid").forEach((g) => {
              [...g.children].forEach((c, i) => {
                if (!c.classList.contains("fade-up")) {
                  c.classList.add("fade-up", "delay-" + ((i % 3) + 1));
                }
              });
            });
          }
            io.disconnect();
            document.querySelectorAll(".fade-up").forEach((el) => io.observe(el));
          };
          window.__observeReveals();
        }
        updateReveals();
        requestAnimationFrame(updateReveals);
      })();
      document.addEventListener("DOMContentLoaded", () => { if (window.__observeReveals) window.__observeReveals(); });


/* Smooth cross-page navigation & bfcache restore */
(function () {
  if (window.__escbashNavBound) return;
  window.__escbashNavBound = true;
  const reducedMotion = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isSameOrigin = (u) =>
    location.protocol === "file:" ? u.protocol === "file:" : u.origin === location.origin;

  window.__escbashGo = function (dest, opts) {
    if (!dest) return;
    let url;
    try {
      url = new URL(dest, location.href);
    } catch (e) {
      location.href = dest;
      return;
    }
    if (url.pathname === location.pathname && url.hash) {
      location.href = url.href;
      return;
    }
    const hadOpenMenu = window.__escbashMegaMenu ? window.__escbashMegaMenu.closeAll() : false;
          const menuOpen = (opts && opts.fromMenu) || hadOpenMenu;

    if (reducedMotion()) {
      location.href = url.href;
      return;
    }
    const hasNativeVT =
      "onpagereveal" in window &&
      typeof CSS !== "undefined" &&
      CSS.supports &&
      CSS.supports("view-transition-name", "top-header");
    if (hasNativeVT) {
      if (menuOpen) {
        setTimeout(() => { location.href = url.href; }, 90);
      } else {
        location.href = url.href;
      }
      return;
    }
    document.documentElement.classList.add("page-leaving");
    setTimeout(() => { location.href = url.href; }, 140);
  };

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented) return;
    const a = e.target.closest("a[href]");
    if (!a || a.target || a.hasAttribute("download") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const rawHref = a.getAttribute("href") || "";
    if (!rawHref || rawHref.startsWith("#")) return;
    let url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (!isSameOrigin(url) || !/\.html?$/i.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    window.__escbashGo(url.href);
  });

  window.addEventListener("pageshow", () => {
    document.documentElement.classList.remove("page-leaving");
    if (window.__escbashMegaMenu) window.__escbashMegaMenu.closeAll();
  });
})();

/* Sync --header-h CSS variable & Mobile Slide-Over Drawer */
(() => {
  const header = document.querySelector(".top-header");
  const headerInner = header && header.querySelector(".header-inner");
  const navLinks = headerInner && headerInner.querySelector(".nav-links");
  const topActions = headerInner && headerInner.querySelector(".top-actions");

  const syncHeaderHeight = () => {
    if (!header) return;
    const h = Math.round(header.getBoundingClientRect().height);
    if (h > 0) document.documentElement.style.setProperty("--header-h", h + "px");
  };
  syncHeaderHeight();
  if (header && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncHeaderHeight).observe(header);
  }
  window.addEventListener("resize", syncHeaderHeight);

  if (!headerInner || !navLinks || !topActions) return;
  if (document.getElementById("mobileMenuBtn") || document.getElementById("learnMenuBtn")) return;

  const burger = document.createElement("button");
  burger.type = "button";
  burger.className = "nav-hamburger";
  burger.id = "mobileMenuBtn";
  burger.setAttribute("aria-label", "Open navigation menu");
  burger.setAttribute("aria-expanded", "false");
  burger.setAttribute("aria-controls", "mobileNavDrawer");
  burger.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<line x1="3" y1="6" x2="21" y2="6"></line>' +
    '<line x1="3" y1="12" x2="21" y2="12"></line>' +
    '<line x1="3" y1="18" x2="21" y2="18"></line>' +
    "</svg>";
  topActions.appendChild(burger);

  const backdrop = document.createElement("div");
  backdrop.className = "mob-drawer-backdrop";
  backdrop.id = "mobileNavBackdrop";

  const drawer = document.createElement("aside");
  drawer.className = "mob-drawer";
  drawer.id = "mobileNavDrawer";
  drawer.setAttribute("aria-label", "Mobile Navigation");
  drawer.setAttribute("aria-hidden", "true");

  const head = document.createElement("div");
  head.className = "mob-drawer-head";
  const title = document.createElement("span");
  title.className = "mob-drawer-title";
  title.textContent = "Navigation";
  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "mob-drawer-close";
  closeBtn.setAttribute("aria-label", "Close navigation menu");
  closeBtn.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<line x1="18" y1="6" x2="6" y2="18"></line>' +
    '<line x1="6" y1="6" x2="18" y2="18"></line>' +
    "</svg>";
  head.appendChild(title);
  head.appendChild(closeBtn);
  drawer.appendChild(head);

  const list = document.createElement("nav");
  list.className = "mob-nav-list";
  list.setAttribute("aria-label", "Mobile Navigation Links");

  const setDrawerOpen = (open) => {
    drawer.classList.toggle("open", open);
    backdrop.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    if (open) {
      if (window.__escbashMegaMenu) window.__escbashMegaMenu.closeAll();
      closeBtn.focus({ preventScroll: true });
    } else {
      burger.focus({ preventScroll: true });
    }
  };

  const syncAccordion = (srcDrop, accPanel) => {
    if (!srcDrop || !accPanel) return;
    accPanel.innerHTML = "";
    const top = srcDrop.querySelector(".cm-top");
    const grid = srcDrop.querySelector(".cm-grid");
    const foot = srcDrop.querySelector(".cm-foot");
    if (top) accPanel.appendChild(top.cloneNode(true));
    if (grid) accPanel.appendChild(grid.cloneNode(true));
    if (foot) accPanel.appendChild(foot.cloneNode(true));
  };

  Array.from(navLinks.children).forEach((item) => {
    if (item.classList.contains("course-trigger")) {
      const targetId = item.getAttribute("aria-controls");
      const srcDrop = targetId && document.getElementById(targetId);
      const accBtn = document.createElement("button");
      accBtn.type = "button";
      accBtn.className = "mob-acc-btn";
      if (item.id) accBtn.setAttribute("data-nav-id", item.id);
      accBtn.setAttribute("aria-expanded", "false");
      accBtn.innerHTML =
        '<span></span><svg class="mob-acc-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';
      accBtn.querySelector("span").textContent = item.textContent.trim();

      const accPanel = document.createElement("div");
      accPanel.className = "mob-acc-panel";

      accBtn.addEventListener("click", () => {
        const next = !accPanel.classList.contains("open");
        if (next) syncAccordion(srcDrop, accPanel);
        accPanel.classList.toggle("open", next);
        accBtn.setAttribute("aria-expanded", next ? "true" : "false");
      });

      accPanel.addEventListener("click", (e) => {
        if (!srcDrop) return;
        const tab = e.target.closest(".cm-tab");
        if (tab) {
          const origTab = srcDrop.querySelector('.cm-tab[data-cm-tab="' + tab.dataset.cmTab + '"]');
          if (origTab) origTab.click();
          syncAccordion(srcDrop, accPanel);
          return;
        }
        const card = e.target.closest(".cm-card");
        if (card) {
          const name = card.dataset.courseName || card.dataset.roadmapName || "";
          const origCard = Array.from(srcDrop.querySelectorAll(".cm-card")).find(
            (c) => (c.dataset.courseName || c.dataset.roadmapName || "") === name,
          );
          setDrawerOpen(false);
          if (origCard) origCard.click();
          return;
        }
        const allBtn = e.target.closest(".cm-all");
        if (allBtn) {
          e.preventDefault();
          const origAll = srcDrop.querySelector(".cm-all");
          setDrawerOpen(false);
          if (origAll) origAll.click();
        }
      });

      list.appendChild(accBtn);
      list.appendChild(accPanel);
    } else if (item.tagName === "A") {
      const a = document.createElement("a");
      a.className = "mob-nav-link" + (item.classList.contains("active") ? " active" : "");
      a.href = item.getAttribute("href") || "#";
      a.textContent = item.textContent.trim();
      a.addEventListener("click", () => setDrawerOpen(false));
      list.appendChild(a);
    }
  });

  drawer.appendChild(list);
  document.body.appendChild(backdrop);
  document.body.appendChild(drawer);

  burger.addEventListener("click", () => setDrawerOpen(true));
  closeBtn.addEventListener("click", () => setDrawerOpen(false));
  backdrop.addEventListener("click", () => setDrawerOpen(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("open")) {
      setDrawerOpen(false);
    }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768 && drawer.classList.contains("open")) {
      setDrawerOpen(false);
    }
  });
})();

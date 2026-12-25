(() => {
  "use strict";

  let collections = null;
  let activeLanguage = "en";

  const byId = (id) => document.getElementById(id);
  const localize = (value, lang) => {
    if (typeof value === "string") return value.trim();
    if (!value || typeof value !== "object") return "";
    const selected = value[lang] || value.en || "";
    return String(selected).trim();
  };
  const assetUrl = (value) => {
    const path = String(value || "").trim();
    if (!path) return "";
    if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) return path;
    if (path.startsWith("/")) return "." + path;
    return path.startsWith("./") ? path : "./" + path.replace(/^\/+/, "");
  };
  const dateValue = (value) => {
    const text = String(value || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}/.test(text)) return null;
    const date = new Date(text.slice(0, 10) + "T12:00:00");
    return Number.isNaN(date.getTime()) ? null : date;
  };
  const formatDate = (value, lang) => {
    const date = dateValue(value);
    if (!date) return String(value || "").trim();
    return new Intl.DateTimeFormat(lang === "zh" ? "zh-HK" : "en-HK", {
      year: "numeric", month: "short", day: "numeric"
    }).format(date);
  };
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined && text !== null) element.textContent = String(text);
    return element;
  };
  const appendImage = (parent, source, alt, className) => {
    const src = assetUrl(source);
    if (!src) return null;
    const frame = make("div", className || "cms-card-image");
    const image = make("img");
    image.src = src;
    image.alt = String(alt || "");
    image.loading = "lazy";
    image.decoding = "async";
    frame.appendChild(image);
    parent.appendChild(frame);
    return frame;
  };
  const showSection = (id, visible) => {
    const section = byId(id);
    if (section) section.classList.toggle("is-visible", Boolean(visible));
  };
  const fillFeed = (containerId, sectionId, headingId, heading, items, renderCard) => {
    const container = byId(containerId);
    if (!container) return;
    container.replaceChildren();
    showSection(sectionId, items.length > 0);
    const headingElement = byId(headingId);
    if (headingElement) headingElement.textContent = heading;
    items.forEach((item) => container.appendChild(renderCard(item)));
  };

  function renderEvents(lang) {
    const raw = Array.isArray(collections?.events?.items) ? collections.events.items : [];
    const items = raw.filter((item) => item && item.visibility === "published");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    items.sort((a, b) => {
      const first = dateValue(a.startDate);
      const second = dateValue(b.startDate);
      const firstUpcoming = first && first >= today;
      const secondUpcoming = second && second >= today;
      if (firstUpcoming !== secondUpcoming) return firstUpcoming ? -1 : 1;
      if (!first || !second) return 0;
      return firstUpcoming ? first - second : second - first;
    });

    const label = byId("publicEventsLabel");
    if (label) label.textContent = lang === "zh" ? "最新消息 / 活動" : "UPDATES / EVENTS";
    fillFeed("publicEventsGrid", "publicEvents", "publicEventsTitle",
      lang === "zh" ? "最新活動" : "Events & Activities", items, (item) => {
        const card = make("article", "cms-card");
        if (item.image) appendImage(card, item.image, localize(item.title, lang));
        const body = make("div", "cms-card-body");
        const meta = make("div", "cms-card-meta");
        meta.appendChild(make("span", "cms-card-kicker", lang === "zh" ? "社團活動" : "CLUB EVENT"));
        const start = formatDate(item.startDate, lang);
        const end = formatDate(item.endDate, lang);
        const dateText = start && end && start !== end ? start + " — " + end : (start || end);
        if (dateText) meta.appendChild(make("span", "cms-card-date", dateText));
        body.appendChild(meta);
        body.appendChild(make("h4", "cms-card-title", localize(item.title, lang)));
        const summary = localize(item.summary, lang);
        if (summary) body.appendChild(make("p", "cms-card-copy", summary));
        const location = localize(item.location, lang);
        if (location) body.appendChild(make("p", "cms-card-detail", location));
        if (item.registrationUrl) {
          const destination = String(item.registrationUrl).trim();
          try {
            const parsedUrl = new URL(destination, window.location.href);
            if (parsedUrl.protocol === "https:" || parsedUrl.protocol === "http:") {
              const link = make("a", "cms-card-link", lang === "zh" ? "活動詳情" : "Event details");
              link.href = parsedUrl.href;
              link.target = "_blank";
              link.rel = "noopener noreferrer";
              body.appendChild(link);
            }
          } catch (error) {
            // Ignore malformed registration URLs supplied through the CMS.
          }
        }
        card.appendChild(body);
        return card;
      });
  }

  function renderProjects(lang) {
    const raw = Array.isArray(collections?.projects?.items) ? collections.projects.items : [];
    const items = raw.filter((item) => item && item.visibility === "published");
    items.sort((a, b) => String(b.startDate || "").localeCompare(String(a.startDate || "")));

    const label = byId("publicProjectsLabel");
    if (label) label.textContent = lang === "zh" ? "服務 / 影響" : "SERVICE / IMPACT";
    fillFeed("publicProjectsGrid", "publicProjects", "publicProjectsTitle",
      lang === "zh" ? "服務項目" : "Service Projects", items, (item) => {
        const card = make("article", "cms-card");
        if (item.image) appendImage(card, item.image, localize(item.title, lang));
        const body = make("div", "cms-card-body");
        const meta = make("div", "cms-card-meta");
        meta.appendChild(make("span", "cms-card-kicker", lang === "zh" ? "社區影響" : "COMMUNITY IMPACT"));
        const dateText = formatDate(item.startDate, lang);
        if (dateText) meta.appendChild(make("span", "cms-card-date", dateText));
        body.appendChild(meta);
        body.appendChild(make("h4", "cms-card-title", localize(item.title, lang)));
        const summary = localize(item.summary, lang);
        if (summary) body.appendChild(make("p", "cms-card-copy", summary));
        const partners = Array.isArray(item.partners) ? item.partners.filter(Boolean) : [];
        if (partners.length) {
          const tags = make("div", "cms-card-tags");
          partners.forEach((partner) => tags.appendChild(make("span", "cms-card-tag", partner)));
          body.appendChild(tags);
        }
        card.appendChild(body);
        return card;
      });
  }

  function renderLeadership(lang) {
    const raw = Array.isArray(collections?.leadership?.officers) ? collections.leadership.officers : [];
    const officers = raw.filter((officer) => officer && String(officer.name || "").trim())
      .slice().sort((a, b) => Number(a.sortOrder ?? 999) - Number(b.sortOrder ?? 999));
    const grid = byId("publicLeadershipGrid");
    if (!grid) return;
    grid.replaceChildren();
    showSection("publicLeadership", officers.length > 0);
    const year = String(collections?.leadership?.rotaractYear || "").trim();
    const label = byId("publicLeadershipLabel");
    if (label) label.textContent = lang === "zh" ? "社團 / 幹事團隊" : "CLUB / LEADERSHIP";
    const title = byId("publicLeadershipTitle");
    if (title) title.textContent = lang === "zh" ? "社團幹事團隊" : "Club Leadership";
    const note = byId("publicLeadershipNote");
    if (note) note.textContent = year ? (lang === "zh" ? year + " 年度幹事團隊" : year + " Leadership Team") : "";
    officers.forEach((officer) => {
      const card = make("article", "cms-person-card");
      if (officer.photo) {
        appendImage(card, officer.photo, String(officer.name || ""), "cms-person-photo");
      } else {
        card.appendChild(make("div", "cms-person-photo cms-person-photo-empty", String(officer.name || "R").trim().charAt(0).toUpperCase()));
      }
      const body = make("div", "cms-person-body");
      body.appendChild(make("div", "cms-card-kicker", String(officer.position || "")));
      body.appendChild(make("h4", "cms-person-name", String(officer.name || "")));
      const bio = localize(officer.bio, lang);
      if (bio) body.appendChild(make("p", "cms-card-copy", bio));
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function renderGallery(lang) {
    const albums = Array.isArray(collections?.gallery?.albums) ? collections.gallery.albums : [];
    const grid = byId("publicGalleryGrid");
    if (!grid) return;
    grid.replaceChildren();
    showSection("publicGallery", albums.length > 0);
    const label = byId("publicGalleryLabel");
    if (label) label.textContent = lang === "zh" ? "社團 / 活動相簿" : "MOMENTS / GALLERY";
    const title = byId("publicGalleryTitle");
    if (title) title.textContent = lang === "zh" ? "活動相簿" : "Club Gallery";
    albums.forEach((album) => {
      const card = make("article", "cms-album-card");
      const photos = Array.isArray(album.photos) ? album.photos.filter((photo) => photo && photo.image) : [];
      const cover = album.coverImage || photos[0]?.image;
      if (cover) appendImage(card, cover, localize(album.title, lang), "cms-album-cover");
      const body = make("div", "cms-album-body");
      body.appendChild(make("h4", "cms-card-title", localize(album.title, lang)));
      const description = localize(album.description, lang);
      if (description) body.appendChild(make("p", "cms-card-copy", description));
      card.appendChild(body);
      if (photos.length) {
        const photoGrid = make("div", "cms-gallery-photos");
        photos.forEach((photo) => {
          const figure = make("figure", "cms-gallery-photo");
          appendImage(figure, photo.image, localize(photo.altText, lang) || localize(photo.caption, lang), "cms-gallery-photo-frame");
          const caption = localize(photo.caption, lang);
          if (caption) figure.appendChild(make("figcaption", "", caption));
          photoGrid.appendChild(figure);
        });
        card.appendChild(photoGrid);
      }
      grid.appendChild(card);
    });
  }

  function render(lang) {
    activeLanguage = lang === "zh" ? "zh" : "en";
    if (!collections) return;
    renderEvents(activeLanguage);
    renderProjects(activeLanguage);
    renderLeadership(activeLanguage);
    renderGallery(activeLanguage);
  }

  async function load() {
    const files = {
      events: "./content/events.json",
      projects: "./content/projects.json",
      leadership: "./content/leadership.json",
      gallery: "./content/gallery.json"
    };
    const entries = await Promise.all(Object.entries(files).map(async ([key, path]) => {
      try {
        const response = await fetch(path, { cache: "no-store" });
        if (!response.ok) throw new Error("Unable to load " + path);
        return [key, await response.json()];
      } catch (error) {
        console.info("RACHKFC public collection unavailable: " + path, error);
        return [key, null];
      }
    }));
    collections = Object.fromEntries(entries);
    render(activeLanguage);
  }

  window.RACHKFC_PUBLIC_CONTENT = { load, render };
})();
// Reservation: saved in the database first, then WhatsApp opens with the message ready.
(() => {
  const GHASS = "212724207095", form = $("#reserve"), note = $("#reserve-note"), send = $("button", form), title = $("#tickets-h"), list = $("#phases");
  const STATE = { open: p => `${p.price} MAD`, soon: () => "Soon", sold_out: () => "Sold out" };
  let phases = [{ id: "first", label: "FIRST", price: 300, state: "open" }, { id: "second", label: "SECOND", state: "soon" }, { id: "final", label: "FINAL", state: "soon" }];   // shown until the database answers

  function show() {
    const open = phases.find(p => p.state === "open"), gone = phases.every(p => p.state === "sold_out");
    title.textContent = open ? `One ticket, ${open.price} MAD` : gone ? "Sold out" : "Tickets soon";
    list.replaceChildren(...phases.map(p => {
      const l = document.createElement("label"), i = document.createElement("input"), b = document.createElement("b"), s = document.createElement("span");
      Object.assign(i, { type: "radio", name: "phase", value: p.id, required: true, disabled: p.state !== "open", checked: p === open });
      b.textContent = p.label; s.textContent = STATE[p.state](p); l.append(i, b, s); return l;
    }));
    send.disabled = !open; send.textContent = open ? "Reserve on WhatsApp" : gone ? "Sold out" : "Opening soon";
  }
  const load = () => api("/rest/v1/phases?select=id,label,price,state&order=pos").then(p => { if (p?.length) { phases = p; show(); } }).catch(() => {});
  show(); load();

  function say(text, link, label) {
    note.textContent = text + " ";
    if (link) { const a = document.createElement("a"); a.href = link; a.textContent = label; note.append(a); }
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form)), tel = intlPhone(f.phone), p = phases.find(x => x.id === f.phase), promo = f.promo.replace(/\s/g, "").toUpperCase();
    if (!tel) { say("Check your WhatsApp number: 06 12 34 56 78, or + and the country code."); form.phone.focus(); return; }
    const text = ref => [`Salut MAZAL ! Je veux réserver ma place pour le 31 décembre.`, `Nom : ${f.first} ${f.last}`, `Âge : ${f.age}`, `Téléphone : ${tel}`, `${f.gender === "F" ? "Fille" : "Garçon"}`,
      `Ticket : ${p.label}, ${p.price} DH`, `Paiement : ${f.pay === "cash" ? "espèces" : "virement"}`, ...(promo ? [`Code promo : ${promo} (1 boisson offerte)`] : []), ...(ref ? [`Référence : ${ref}`] : [])].join("\n");
    send.disabled = true; send.textContent = "Saving…"; note.textContent = "";
    try {
      const ref = await api("/rest/v1/rpc/reserve", { method: "POST", body: { p_first: f.first, p_last: f.last, p_age: +f.age, p_phone: tel, p_gender: f.gender, p_phase: f.phase, p_pay: f.pay, p_adult: !!f.adult, p_consent: !!f.consent, p_trap: f.website, p_promo: promo } });
      const link = whatsapp(GHASS, text(ref));
      form.reset(); show();
      say(`Saved. Your reference is ${ref}. ${promo ? "Your code gives you one free drink. " : ""}Your place is confirmed once you've paid. If WhatsApp didn't open,`, link, "send us the message here.");
      location.href = link;                                     // not a new window: phones block those after a wait
    } catch (err) {
      show();
      if (err.message === "TOO_MANY") say("We already have several requests. Wait a little, or", whatsapp(GHASS, text()), "write to us on WhatsApp.");
      else if (err.message === "PHASE_CLOSED") { await load(); say("This ticket has just closed. Choose another one."); }
      else if (err.message === "PROMO_BAD") { say("This promo code doesn't work. Correct it, or leave it empty."); form.promo.focus(); }
      else if (err.message === "ADULTS_ONLY") say("This night is for 18 and over.");
      else say("We couldn't save it. Nothing is lost:", whatsapp(GHASS, text()), "send it to us on WhatsApp.");
    }
  });
})();

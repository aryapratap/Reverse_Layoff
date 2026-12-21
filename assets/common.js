/* Shared helpers for both pages. */
(function () {
  const C = window.TB_CONFIG || {};

  // Contact links: <a data-contact="Subject line">
  document.querySelectorAll('[data-contact]').forEach(function (a) {
    a.href = 'mailto:' + C.CONTACT_EMAIL + '?subject=' + encodeURIComponent(a.getAttribute('data-contact'));
  });

  window.TB = {
    $: function (id) { return document.getElementById(id); },

    // Approved people from the backend
    listPeople: async function () {
      try {
        const res = await fetch(C.API_URL + '?action=list');
        const data = await res.json();
        return Array.isArray(data.people) ? data.people : [];
      } catch (e) {
        return null; // null = could not load
      }
    },

    submit: async function (payload) {
      // Plain-text body avoids a CORS preflight with Apps Script.
      const res = await fetch(C.API_URL, { method: 'POST', body: JSON.stringify(payload) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'Something went wrong.');
    }
  };
})();

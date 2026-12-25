import escapeHtml from '../../backend/escapeHtml.js'; // B3.6 Output encoding
import './mijn-studenten.css';

function getNow() {
  return new Date();
}

function berekenVoortgang(startDatum, eindDatum) {
  if (!startDatum || !eindDatum) return null;
  const start = new Date(startDatum);
  const eind = new Date(eindDatum);
  const nu = getNow();
  let totaalWeken = 1;
  const nextStart = new Date(startDatum);
  nextStart.setHours(12, 0, 0, 0);
  const startDay = nextStart.getDay();
  const daysToMonday = startDay === 1 ? 7 : 8 - startDay;
  nextStart.setDate(nextStart.getDate() + daysToMonday);
  const endObj = new Date(eindDatum);
  endObj.setHours(12, 0, 0, 0);
  while (nextStart <= endObj) {
    totaalWeken++;
    nextStart.setDate(nextStart.getDate() + 7);
  }
  const verstrekenDagen = Math.max(0, Math.floor((nu - start) / (1000 * 60 * 60 * 24)));
  const verstrekenWeken = Math.floor(verstrekenDagen / 7);
  const dagenOver = Math.max(0, Math.ceil((eind - nu) / (1000 * 60 * 60 * 24)));
  return {
    weken: verstrekenWeken,
    totaal: totaalWeken,
    dagenOver: dagenOver,
  };
}

function berekenLogboekProgress(stageId, startDatum, eindDatum) {
  const empty = { ingediend: 0, totaal: 0, goedgekeurd: 0, laasteLogboek: null };
  if (!startDatum || !eindDatum || !stageId) return empty;

  const start = new Date(startDatum);
  const eind = new Date(eindDatum);
  const nu = getNow();

  let totalWeeks = 1;
  const nextStart = new Date(startDatum);
  nextStart.setHours(12, 0, 0, 0);
  const startDay = nextStart.getDay();
  const daysToMonday = startDay === 1 ? 7 : 8 - startDay;
  nextStart.setDate(nextStart.getDate() + daysToMonday);
  const endObj = new Date(eindDatum);
  endObj.setHours(12, 0, 0, 0);
  while (nextStart <= endObj) {
    totalWeeks++;
    nextStart.setDate(nextStart.getDate() + 7);
  }

  function getWeekDates(weekIndex) {
    const weekStart = new Date(start);
    weekStart.setHours(12, 0, 0, 0);
    if (weekIndex === 0) {
      while (weekStart.getDay() === 0 || weekStart.getDay() === 6) {
        weekStart.setDate(weekStart.getDate() + 1);
      }
    } else {
      const startDay = start.getDay();
      const daysToMonday = startDay === 1 ? 7 : 8 - startDay;
      weekStart.setDate(start.getDate() + daysToMonday + (weekIndex - 1) * 7);
    }
    const weekEnd = new Date(weekStart);
    if (weekIndex === 0) {
      weekEnd.setDate(weekEnd.getDate() + (5 - weekStart.getDay()));
    } else {
      weekEnd.setDate(weekEnd.getDate() + 4);
    }
    if (eind && weekEnd > eind) {
      weekEnd.setTime(eind.getTime());
    }
    return { startDateObj: new Date(weekStart), endDateObj: new Date(weekEnd) };
  }

  return fetch('/api/logboek/stage/' + stageId, { credentials: 'include' })
    .then(function(res) { return res.json(); })
    .then(function(entries) {
      if (!Array.isArray(entries)) return empty;

      let submittedWeeks = 0;
      let goedgekeurdWeeks = 0;
      let laasteLogboek = null;

      for (let w = 0; w < totalWeeks; w++) {
        const dates = getWeekDates(w);
        const ws = new Date(dates.startDateObj); ws.setHours(0,0,0,0);
        const we = new Date(dates.endDateObj); we.setHours(23,59,59,999);

        const weekEntries = entries.filter(function(e) {
          if (!e.datum) return false;
          const d = new Date(e.datum);
          return d >= ws && d <= we;
        });

        const gevinkteEntries = weekEntries.filter(e => e.status === 'INGEVULD' && e.gevinkt_door_stagementor);
        if (weekEntries.length > 0 && gevinkteEntries.length === weekEntries.length) {
          submittedWeeks++;
        }
      }

      var filledEntries = entries.filter(function(e) { return e.status === 'INGEVULD' && e.datum; });
      if (filledEntries.length > 0) {
        filledEntries.sort(function(a, b) { return new Date(b.datum) - new Date(a.datum); });
        laasteLogboek = new Date(filledEntries[0].datum).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' });
      }

      return {
        ingediend: submittedWeeks,
        totaal: totalWeeks,
        goedgekeurd: submittedWeeks,
        laasteLogboek: laasteLogboek,
      };
    })
    .catch(function() { return empty; });
}

function normalizeDate(d) {
  const n = new Date(d);
  n.setHours(0, 0, 0, 0);
  return n;
}

function bepaalMijlpalen(rawStatus, startDatum, eindDatum) {
  const volgorde = ['AANVRAAG', 'GOEDGEKEURD', 'DOCUMENTGEUPLOADED', 'KLAAR'];
  const huidigeIndex = volgorde.indexOf(rawStatus);

  const isGoedgekeurd = huidigeIndex >= volgorde.indexOf('GOEDGEKEURD');
  const isDocumentIngediend = huidigeIndex >= volgorde.indexOf('DOCUMENTGEUPLOADED');
  const isKlaar = rawStatus === 'KLAAR';

  let hasStarted = isKlaar;
  if (!hasStarted && startDatum) {
      hasStarted = normalizeDate(startDatum) <= normalizeDate(getNow());
  }

  let isTussentijds = isKlaar;
  if (!isTussentijds && startDatum && eindDatum) {
    const nu = getNow();
    const start = new Date(startDatum);
    const eind = new Date(eindDatum);
    const midpoint = new Date((start.getTime() + eind.getTime()) / 2);
    isTussentijds = nu >= midpoint;
  }

  return [
    { label: 'Voorstel goedgekeurd', gedaan: isGoedgekeurd },
    { label: 'Overeenkomst ondertekend', gedaan: isDocumentIngediend },
    { label: 'Stage gestart', gedaan: hasStarted },
    { label: 'Tussentijdse evaluatie', gedaan: isTussentijds },
    { label: 'Finale evaluatie', gedaan: isKlaar },
  ];
}

function mapFrontendStatus(rawStatus) {
  if (rawStatus === 'AANVRAAG') return 'in_afwachting';
  if (rawStatus === 'KLAAR') return 'afgelopen';
  if (rawStatus === 'GOEDGEKEURD' || rawStatus === 'DOCUMENTGEUPLOADED') return 'lopend';
  if (rawStatus === 'AFGEKEURD') return 'afgekeurd';
  if (rawStatus === 'AANPASSINGENVEREISD') return 'aanpassingen';
  return 'lopend';
}

function renderMijlpalen(lijst) {
  return lijst.map(function(m, i) {
    const lijn = i < lijst.length - 1
      ? `<div class="dc-mijlpaal-lijn${m.gedaan && lijst[i + 1].gedaan ? ' dc-mijlpaal-lijn--gedaan' : ''}"></div>`
      : '';
    return `
      <div class="dc-mijlpaal">
        <div class="dc-mijlpaal-cirkel dc-mijlpaal-cirkel--${m.gedaan ? 'gedaan' : 'open'}">
          ${m.gedaan ? '&#10003;' : i + 1}
        </div>
        <span class="dc-mijlpaal-label">${m.label}</span>
      </div>
      ${lijn}
    `;
  }).join('');
}

function renderKaartAfwachting(s) {
  return `
    <div class="dc-card">
      <div class="dc-card-top">
        <div>
          <h2 class="dc-card-naam">${escapeHtml(s.naam)}</h2>
          <p class="dc-card-bedrijf">${escapeHtml(s.bedrijf)}</p>
        </div>
        <span class="dc-badge dc-badge--afwachting">In afwachting van commissie</span>
      </div>
      <div class="dc-meta">
        <span><strong>Mentor:</strong> ${escapeHtml(s.mentor)}</span>
        <span><strong>Periode:</strong> ${escapeHtml(s.periodeStart)} – ${escapeHtml(s.periodeEind)}</span>
      </div>
      <p class="dc-mijlpalen-label">Mijlpalen</p>
      <div class="dc-mijlpalen">
        ${renderMijlpalen(s.mijlpalen)}
      </div>
      <div class="dc-card-footer">
        <span class="dc-laatste-logboek dc-laatste-logboek--leeg">Nog geen logboeken</span>
        <button class="dc-btn dc-btn--afwachting" disabled>In afwachting van commissie</button>
      </div>
    </div>
  `;
}

function renderKaarten(lijst) {
  return lijst.map(function(s) {
    if (s.status === 'in_afwachting') return renderKaartAfwachting(s);
    const periodePercent = s.voortgang ? Math.round((s.voortgang.weken / s.voortgang.totaal) * 100) : 0;
    const logboekPercent = s.logboek && s.logboek.totaal > 0 ? Math.round((s.logboek.ingediend / s.logboek.totaal) * 100) : 0;

    return `
      <div class="dc-card dc-card--clickable" data-student-id="${escapeHtml(s.id)}">
        <div class="dc-card-top">
          <div>
            <h2 class="dc-card-naam">${escapeHtml(s.naam)}</h2>
            <p class="dc-card-bedrijf">${escapeHtml(s.bedrijf)}</p>
          </div>
          <div class="dc-badges">
            <span class="dc-badge dc-badge--${s.status === 'afgelopen' ? 'afgerond' : 'lopend'}">${s.status === 'afgelopen' ? 'Afgerond' : 'Lopend'}</span>
            ${s.nieuwLogboek > 0 ? `<span class="dc-badge dc-badge--logboek">${escapeHtml(s.nieuwLogboek)} nieuw logboek</span>` : ''}
            ${s.finaleEvalReady ? '<span class="dc-badge dc-badge--evaluatie">Evaluatie gereed</span>' : ''}
          </div>
        </div>
        <div class="dc-meta">
          <span><strong>Mentor:</strong> ${escapeHtml(s.mentor)}</span>
          <span><strong>Periode:</strong> ${escapeHtml(s.periodeStart)} – ${escapeHtml(s.periodeEind)}</span>
        </div>
        <div class="dc-voortgang">
          <div class="dc-voortgang-rij">
            <span class="dc-voortgang-label">Voortgang stageperiode</span>
            <div class="dc-voortgang-bar-wrap">
              <div class="dc-voortgang-bar dc-voortgang-bar--periode" style="width: ${periodePercent}%"></div>
            </div>
            <span class="dc-voortgang-info">${s.voortgang ? s.voortgang.weken + ' / ' + s.voortgang.totaal + ' weken' + (s.voortgang.dagenOver > 0 ? ' · nog ' + s.voortgang.dagenOver + ' dagen' : '') : 'Geen data'}</span>
          </div>
          <div class="dc-voortgang-rij">
            <span class="dc-voortgang-label">Logboek</span>
            <div class="dc-voortgang-bar-wrap">
              <div class="dc-voortgang-bar dc-voortgang-bar--logboek" style="width: ${logboekPercent}%"></div>
            </div>
            <span class="dc-voortgang-info">${s.logboek ? s.logboek.ingediend + ' / ' + s.logboek.totaal + ' weken ingediend · ' + s.logboek.goedgekeurd + ' goedgekeurd' : 'Geen logboeken'}</span>
          </div>
        </div>
        <div class="dc-mijlpalen">
          ${renderMijlpalen(s.mijlpalen)}
        </div>
        <div class="dc-card-footer">
          <span class="dc-laatste-logboek">${escapeHtml(s.laasteLogboek ? 'Laatste logboek: ' + s.laasteLogboek : 'Nog geen logboeken')}</span>
          ${s.eindpunt ? `<span class="dc-badge dc-badge--eindpunt">Eindpunt: ${escapeHtml(s.eindpunt)}</span>` : ''}
          <button class="dc-btn" data-id="${escapeHtml(s.id)}" data-student-id="${escapeHtml(s.studentId)}">Student Bekijken</button>
        </div>
      </div>
    `;
  }).join('');
}

function setupFilter(studenten) {
  document.querySelectorAll('.dc-nav-item').forEach(function(item) {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      document.querySelectorAll('.dc-nav-item').forEach(function(i) { i.classList.remove('active'); });
      item.classList.add('active');

      const filter = item.dataset.filter;
      const gefilterd = filter === 'actief'
        ? studenten.filter(function(s) { return s.status === 'lopend'; })
        : filter === 'alle'
          ? studenten
              .slice()
              .sort(function(a, b) { return a.status === 'in_afwachting' ? -1 : 1; })
          : filter === 'afgelopen'
            ? studenten.filter(function(s) { return s.status === 'afgelopen'; })
            : [];

      document.querySelector('.dc-kaarten').innerHTML = renderKaarten(gefilterd);
      setupStudentButtons(studenten);
    });
  });
}

function setupStudentButtons(studenten) {
  document.querySelectorAll('.dc-card--clickable').forEach(function(card) {
    card.addEventListener('click', function(e) {
      if (e.target.closest('.dc-btn')) return;
      const id = parseInt(card.dataset.studentId);
      const student = studenten.find(function(s) { return s.id === id; });
      if (!student) return;
      import('./student-detail.js').then(function(m) { m.renderStudentDetail(student, renderMijnStudenten._user); });
    });
  });

  document.querySelectorAll('.dc-card--clickable .dc-btn').forEach(function(btn) {
    btn.addEventListener('click', function(e) {
      e.stopPropagation();
      const id = parseInt(btn.dataset.id);
      const student = studenten.find(function(s) { return s.id === id; });
      if (!student) return;
      import('./student-detail.js').then(function(m) { m.renderStudentDetail(student, renderMijnStudenten._user); });
    });
  });
}

export async function renderMijnStudenten(app, user) {
  const container = app || document.querySelector('#app');
  let stages = [];
  renderMijnStudenten._user = user || null;

  if (user && user.user_id) {
    try {
      const res = await fetch('/api/stages/docent/' + user.user_id, { credentials: 'include' });
      const data = await res.json();
      if (Array.isArray(data)) stages = data;
    } catch (err) {
      console.error('Fout bij ophalen stages:', err);
    }
  }

  const studenten = await Promise.all(stages.map(async function(s) {
    const frontendStatus = mapFrontendStatus(s.rawStatus);
    const voortgang = berekenVoortgang(s.stageDetails.start, s.stageDetails.einde);
    const logboek = await berekenLogboekProgress(s.id, s.stageDetails.start, s.stageDetails.einde);

    let finaleEvalReady = false;
    try {
      const evalRes = await fetch('/api/evaluaties/status?stage_id=' + s.id + '&type_evaluatie=finale', { credentials: 'include' });
      const evalData = await evalRes.json();
      if (evalData.bestaat && Array.isArray(evalData.evaluaties) && evalData.evaluaties.length > 0) {
        const allStudentSubmitted = evalData.evaluaties.every(function(e) { return e.ingediend_student; });
        const allMentorSubmitted = evalData.evaluaties.every(function(e) { return e.ingediend_mentor; });
        const allDocentSubmitted = evalData.evaluaties.every(function(e) { return e.ingediend_docent; });
        finaleEvalReady = allStudentSubmitted && allMentorSubmitted && !allDocentSubmitted;
      }
    } catch (_) {}

    return {
      id: s.id,
      studentId: s.studentId,
      naam: s.naam,
      email: s.studentEmail,
      bedrijf: s.bedrijf.naam || 'Onbekend bedrijf',
      mentor: s.stagementor.naam || 'Geen mentor',
      startDatum: s.stageDetails.start || null,
      eindDatum: s.stageDetails.einde || null,
      periodeStart: s.stageDetails.start ? new Date(s.stageDetails.start).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' }) : '–',
      periodeEind: s.stageDetails.einde ? new Date(s.stageDetails.einde).toLocaleDateString('nl-BE', { day: 'numeric', month: 'short', year: 'numeric' }) : '–',
      status: frontendStatus,
      rawStatus: s.rawStatus,
      nieuwLogboek: 0,
      voortgang: voortgang,
      logboek: logboek,
      finaleEvalReady: finaleEvalReady,
      mijlpalen: bepaalMijlpalen(s.rawStatus, s.stageDetails.start, s.stageDetails.einde),
      laasteLogboek: logboek.laasteLogboek,
      eindpunt: s.eindresultaat != null ? `${s.eindresultaat}/20` : null,
      stageData: s,
    };
  }));

  const actief    = studenten.filter(function(s) { return s.status === 'lopend'; });
  const afgelopen = studenten.filter(function(s) { return s.status === 'afgelopen'; });
  const displayName = user ? (user.last_name ? user.last_name.toUpperCase().replace(/^PROF\.\s*/i, '') + ' ' + (user.first_name || '').replace(/^Prof\.\s*/i, '') : (user.first_name || '').replace(/^Prof\.\s*/i, '') || 'Docent') : 'Docent';

  container.innerHTML = `
    <div class="dc-layout">
      <aside class="dc-sidebar">
        <div class="dc-sidebar-top">
          <div class="dc-logo">
            <span class="dc-logo-title">EhB-docent</span>
            <span class="dc-logo-sub">Erasmushogeschool Brussel</span>
          </div>
          <nav class="dc-nav">
            <a href="#" class="dc-nav-item active" data-filter="actief">Actieve stages <span class="dc-nav-count">(${actief.length})</span></a>
            <a href="#" class="dc-nav-item" data-filter="alle">Alle studenten <span class="dc-nav-count">(${studenten.length})</span></a>
            <a href="#" class="dc-nav-item" data-filter="afgelopen">Afgelopen stages <span class="dc-nav-count">(${afgelopen.length})</span></a>
          </nav>
        </div>
        <div class="dc-sidebar-bottom">
          <span class="dc-user-name">Docent ${escapeHtml(displayName)}</span>
          <a href="/" class="dc-logout">Uitloggen</a>
        </div>
      </aside>
      <main class="dc-main">
        <h1 class="dc-main-title">Mijn Studenten</h1>
        <p class="dc-main-sub">Welkom, Docent ${escapeHtml(displayName)}</p>
        <div class="dc-kaarten">
          ${studenten.length > 0 ? renderKaarten(actief) : '<p>Geen actieve stages gevonden.</p>'}
        </div>
      </main>
    </div>
  `;

  setupFilter(studenten);
  setupStudentButtons(studenten);
}

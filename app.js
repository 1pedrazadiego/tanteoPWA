(function () {
  "use strict";

  var STORAGE_KEY = "tanteo.match.v1";
  var GAMES = {
    pocha: {
      id: "pocha",
      name: "Pocha",
      description: "Predice bazas y celebra cada acierto",
      mode: "Jugadores",
      type: "Individual",
      defaultCount: 4,
      icon: "assets/espadas.svg",
      iconAlt: "Palo de espadas",
      accent: "#3667ae",
      accentDark: "#274b82",
      soft: "#eaf0f9",
      rule: "Acierto: 10 + 5 por baza. Fallo: −5 por cada baza de diferencia. Si pinta en oros, toda la puntuación de la ronda se duplica."
    },
    subasta: {
      id: "subasta",
      name: "Subasta",
      description: "Contratos, estrategia y dos equipos",
      mode: "Equipos",
      type: "Por equipos",
      defaultCount: 2,
      icon: "assets/oros.svg",
      iconAlt: "Palo de oros",
      accent: "#be8014",
      accentDark: "#8f5e0d",
      soft: "#fbf1dd",
      rule: "Si el equipo subastador alcanza o supera lo subastado, se suma esa cantidad. Si falla, la cantidad se suma al equipo contrario."
    },
    mus: {
      id: "mus",
      name: "Mus",
      description: "Piedras, amarracos y mucha pareja",
      mode: "Equipos",
      type: "Por equipos",
      defaultCount: 2,
      icon: "assets/bastos.svg",
      iconAlt: "Palo de bastos",
      accent: "#347e50",
      accentDark: "#255d3a",
      soft: "#e9f3ed",
      rule: "Suma las piedras ganadas en cada mano. La partida termina al alcanzar 40 piedras."
    },
    chinchon: {
      id: "chinchon",
      name: "Chinchón",
      description: "Menos puntos, más cerca de ganar",
      mode: "Jugadores",
      type: "Individual",
      defaultCount: 4,
      icon: "assets/copas.svg",
      iconAlt: "Palo de copas",
      accent: "#bb5242",
      accentDark: "#8d3c31",
      soft: "#f8eae7",
      rule: "Admite −10. Escribe «chinchón» para declarar un ganador inmediato. En el resto de casos gana quien tenga menos puntos."
    }
  };

  var view = document.getElementById("view");
  var heroTitle = document.getElementById("heroTitle");
  var heroSubtitle = document.getElementById("heroSubtitle");
  var backButton = document.getElementById("backButton");
  var modal = document.getElementById("modal");
  var modalSheet = modal.querySelector(".modal__sheet");
  var modalEyebrow = document.getElementById("modalEyebrow");
  var modalTitle = document.getElementById("modalTitle");
  var modalDescription = document.getElementById("modalDescription");
  var modalForm = document.getElementById("modalForm");
  var toastElement = document.getElementById("toast");

  var screen = "home";
  var selectedGameId = null;
  var draftNames = [];
  var match = loadMatch();
  var deferredInstallPrompt = null;
  var toastTimer = null;

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function participantId(index) {
    return "p-" + Date.now().toString(36) + "-" + index + "-" + Math.random().toString(36).slice(2, 7);
  }

  function currentGame() {
    var id = match ? match.gameId : selectedGameId;
    return GAMES[id] || GAMES.pocha;
  }

  function gameStyle(game) {
    return "--accent:" + game.accent + ";--accent-dark:" + game.accentDark + ";--soft:" + game.soft;
  }

  function updateHero(title, subtitle, showBack) {
    heroTitle.textContent = title;
    heroSubtitle.textContent = subtitle;
    backButton.classList.toggle("is-hidden", !showBack);
  }

  function render() {
    closeModal();
    if (screen === "setup") {
      renderSetup();
    } else if (screen === "score" && match) {
      renderScore();
    } else {
      screen = "home";
      renderHome();
    }
    window.scrollTo(0, 0);
  }

  function renderHome() {
    updateHero("Que empiece la partida", "Marcadores claros para disfrutar más de la mesa", false);

    var gameCards = Object.keys(GAMES).map(function (id) {
      var game = GAMES[id];
      return [
        '<button class="game-card" type="button" data-game="', id, '" style="', gameStyle(game), '">',
          '<span class="game-card__icon"><img src="', game.icon, '" alt="', game.iconAlt, '"></span>',
          '<span class="game-card__copy">',
            "<h2>", game.name, "</h2>",
            "<p>", game.description, "</p>",
            '<span class="chip" style="--chip-color:', game.accent, ";--chip-bg:", game.soft, '">', game.type, "</span>",
          "</span>",
          '<span class="game-card__arrow" aria-hidden="true">›</span>',
        "</button>"
      ].join("");
    }).join("");

    var saved = "";
    if (match && GAMES[match.gameId]) {
      var savedGame = GAMES[match.gameId];
      var status = match.winnerId ? "Partida finalizada" : "Ronda " + (match.round + 1);
      saved = [
        '<section class="saved-card">',
          '<span class="eyebrow">Partida en curso</span>',
          "<h2>", savedGame.name, "</h2>",
          "<p>", status, " · ", match.participants.length, " ", savedGame.mode.toLowerCase(), "</p>",
          '<button class="button button--full button--dark" type="button" data-action="resume">Continuar partida <span aria-hidden="true">→</span></button>',
        "</section>"
      ].join("");
    }

    view.innerHTML = [
      '<p class="intro">Elige un juego, reúne a la mesa y deja que Tanteo haga las cuentas.</p>',
      '<p class="section-label">Elige un juego</p>',
      '<div class="game-list">', gameCards, "</div>",
      saved,
      '<aside class="install-hint">',
        '<p><strong>¿Lo quieres como una app?</strong> Instala Tanteo en la pantalla de inicio y úsalo incluso sin conexión.</p>',
        '<div class="utility-row">',
          '<button class="button button--small button--secondary" type="button" data-action="install">Cómo instalar</button>',
        "</div>",
      "</aside>",
      '<p class="footer-note">Sin anuncios · Tus partidas solo se guardan en este dispositivo</p>'
    ].join("");

    Array.prototype.forEach.call(view.querySelectorAll("[data-game]"), function (button) {
      button.addEventListener("click", function () {
        selectedGameId = button.getAttribute("data-game");
        var game = GAMES[selectedGameId];
        draftNames = Array.from({ length: game.defaultCount }, function () { return ""; });
        screen = "setup";
        render();
      });
    });

    var resume = view.querySelector('[data-action="resume"]');
    if (resume) {
      resume.addEventListener("click", function () {
        screen = "score";
        render();
      });
    }

    view.querySelector('[data-action="install"]').addEventListener("click", installApp);
  }

  function renderSetup() {
    var game = GAMES[selectedGameId];
    if (!game) {
      screen = "home";
      render();
      return;
    }

    updateHero(game.name, "Prepara la mesa antes de empezar", true);

    var fields = draftNames.map(function (name, index) {
      return [
        '<label class="field">',
          "<span>", game.mode === "Equipos" ? "Equipo " : "Jugador ", index + 1, "</span>",
          '<input class="input participant-name" type="text" maxlength="30" autocomplete="off" enterkeyhint="next" ',
          'data-index="', index, '" value="', escapeHtml(name), '" placeholder="Escribe un nombre">',
        "</label>"
      ].join("");
    }).join("");

    var addButton = game.mode === "Equipos" ? "" : [
      '<button class="button button--full button--secondary" type="button" data-action="add-participant">',
      "＋ Añadir ", game.mode === "Equipos" ? "equipo" : "jugador",
      "</button>"
    ].join("");

    view.innerHTML = [
      '<section style="', gameStyle(game), '">',
        '<div class="setup-note">',
          '<span class="setup-note__icon" aria-hidden="true">', game.mode === "Equipos" ? "2" : "☺", "</span>",
          "<span>", game.mode === "Equipos"
            ? "Nombra a los equipos que se enfrentan en esta partida."
            : "Añade los nombres de quienes se sientan a la mesa.", "</span>",
        "</div>",
        '<p class="section-label">', game.mode === "Equipos" ? "Nombres de los equipos" : "Nombres de los jugadores", "</p>",
        '<div class="fields">', fields, "</div>",
        '<div class="setup-actions">',
          addButton,
          '<button class="button button--full" type="button" data-action="start">Empezar partida <span aria-hidden="true">→</span></button>',
        "</div>",
      "</section>"
    ].join("");

    Array.prototype.forEach.call(view.querySelectorAll(".participant-name"), function (input) {
      input.addEventListener("input", function () {
        draftNames[Number(input.getAttribute("data-index"))] = input.value;
      });
    });

    var addParticipant = view.querySelector('[data-action="add-participant"]');
    if (addParticipant) {
      addParticipant.addEventListener("click", function () {
        captureDraftNames();
        draftNames.push("");
        renderSetup();
        var inputs = view.querySelectorAll(".participant-name");
        inputs[inputs.length - 1].focus();
      });
    }

    view.querySelector('[data-action="start"]').addEventListener("click", startMatch);
  }

  function captureDraftNames() {
    Array.prototype.forEach.call(view.querySelectorAll(".participant-name"), function (input) {
      draftNames[Number(input.getAttribute("data-index"))] = input.value;
    });
  }

  function startMatch() {
    captureDraftNames();
    var game = GAMES[selectedGameId];
    var names = draftNames.map(function (name) { return name.trim(); }).filter(Boolean);

    if (names.length < 2) {
      showToast("Añade al menos dos participantes");
      return;
    }
    if (game.mode === "Equipos" && names.length !== 2) {
      showToast(game.name + " necesita exactamente dos equipos");
      return;
    }

    if (match) {
      openModal({
        eyebrow: "Partida guardada",
        title: "¿Crear una partida nueva?",
        description: "La partida actual se sustituirá al empezar la nueva.",
        html: modalActions("Crear nueva partida"),
        onSubmit: function () {
          closeModal();
          createMatch(game, names);
        }
      });
      return;
    }

    createMatch(game, names);
  }

  function createMatch(game, names) {
    match = {
      version: 1,
      gameId: game.id,
      participants: names.map(function (name, index) {
        return { id: participantId(index), name: name, score: 0 };
      }),
      round: 0,
      winnerId: null,
      history: [],
      createdAt: new Date().toISOString()
    };
    saveMatch();
    screen = "score";
    render();
  }

  function sortedParticipants() {
    var game = currentGame();
    return match.participants.slice().sort(function (first, second) {
      if (match.winnerId) {
        if (first.id === match.winnerId) return -1;
        if (second.id === match.winnerId) return 1;
      }
      return game.id === "chinchon" ? first.score - second.score : second.score - first.score;
    });
  }

  function renderScore() {
    var game = currentGame();
    updateHero(game.name, game.mode + " · Marcador de la partida", true);

    var rows = sortedParticipants().map(function (participant, index) {
      var winner = participant.id === match.winnerId;
      var initial = participant.name.trim().charAt(0).toUpperCase() || "?";
      return [
        '<article class="score-row ', index === 0 ? "score-row--leader" : "", '" style="', gameStyle(game), '">',
          '<span class="score-row__rank">', index + 1, "</span>",
          '<span class="score-row__avatar">', escapeHtml(initial), "</span>",
          '<span class="score-row__name">', escapeHtml(participant.name), "</span>",
          '<span class="score-row__points">',
            "<strong", winner ? ' class="winner-word"' : "", ">", winner ? "GANADOR" : participant.score, "</strong>",
            winner ? "" : "<span>" + (game.id === "mus" ? "PIEDRAS" : "PUNTOS") + "</span>",
          "</span>",
        "</article>"
      ].join("");
    }).join("");

    var winnerBanner = "";
    if (match.winnerId) {
      var winner = match.participants.find(function (participant) { return participant.id === match.winnerId; });
      winnerBanner = [
        '<section class="winner-banner">',
          '<span class="winner-banner__trophy" aria-hidden="true">🏆</span>',
          "<strong>", escapeHtml(winner ? winner.name : "Ganador"), " gana la partida</strong>",
          "<span>", game.id === "mus"
            ? "40 piedras alcanzadas en la ronda " + match.round
            : "Chinchón declarado en la ronda " + match.round, "</span>",
        "</section>"
      ].join("");
    }

    view.innerHTML = [
      '<section style="', gameStyle(game), '">',
        '<div class="score-toolbar">',
          '<span class="chip" style="--chip-color:', game.accent, ";--chip-bg:", game.soft, '">RONDA ', match.winnerId ? match.round : match.round + 1, "</span>",
          '<span class="chip">', match.participants.length, " ", game.mode.toUpperCase(), "</span>",
          '<span class="score-toolbar__spacer"></span>',
          '<button class="button button--small button--secondary" type="button" data-action="options">Opciones ···</button>',
        "</div>",
        winnerBanner,
        '<p class="section-label">Clasificación</p>',
        '<div class="score-list">', rows, "</div>",
        '<div class="rule-card">',
          '<span class="rule-card__icon" aria-hidden="true">i</span>',
          "<p><strong>", game.name, ".</strong> ", game.rule, "</p>",
        "</div>",
        match.winnerId
          ? '<button class="button button--full" type="button" data-action="finish">Terminar partida</button>'
          : '<button class="button button--full" type="button" data-action="round">＋ Anotar ronda ' + (match.round + 1) + "</button>",
        '<p class="footer-note">Guardado automático en este dispositivo</p>',
      "</section>"
    ].join("");

    view.querySelector('[data-action="options"]').addEventListener("click", showOptions);
    var roundButton = view.querySelector('[data-action="round"]');
    if (roundButton) roundButton.addEventListener("click", openRoundModal);
    var finishButton = view.querySelector('[data-action="finish"]');
    if (finishButton) finishButton.addEventListener("click", confirmFinish);
  }

  function field(name, label, placeholder, inputMode, value) {
    return [
      '<label class="field">',
        "<span>", label, "</span>",
        '<input class="input" name="', name, '" type="text" inputmode="', inputMode || "numeric",
        '" autocomplete="off" placeholder="', placeholder, '" value="', value || "", '">',
      "</label>"
    ].join("");
  }

  function modalActions(primaryLabel) {
    return [
      '<p class="modal__error" hidden></p>',
      '<div class="modal__actions">',
        '<button class="button button--secondary" type="button" data-close-modal>Cancelar</button>',
        '<button class="button" type="submit">', primaryLabel, "</button>",
      "</div>"
    ].join("");
  }

  function openRoundModal() {
    var game = currentGame();
    if (game.id === "subasta") {
      openSubastaModal();
      return;
    }

    var participants = match.participants.map(function (participant) {
      var inputs;
      if (game.id === "pocha") {
        inputs = '<div class="modal__grid">' +
          field("declared-" + participant.id, "Apostadas", "0", "numeric") +
          field("achieved-" + participant.id, "Logradas", "0", "numeric") +
          "</div>";
      } else if (game.id === "mus") {
        inputs = field("points-" + participant.id, "Piedras ganadas", "0–8", "numeric");
      } else {
        inputs = field("points-" + participant.id, "Puntuación", "Puntos, -10 o chinchón", "text");
      }
      return '<section class="modal__participant"><strong>' + escapeHtml(participant.name) + "</strong>" + inputs + "</section>";
    }).join("");

    var golds = game.id === "pocha"
      ? '<label class="check-row"><input type="checkbox" name="golds"><span>Pinta en oros · puntuación ×2</span></label>'
      : "";

    openModal({
      eyebrow: game.name,
      title: "Ronda " + (match.round + 1),
      description: game.id === "pocha"
        ? "Indica la apuesta y el resultado de cada jugador."
        : game.id === "chinchon"
          ? "Escribe los puntos, −10 o la palabra «chinchón»."
          : "Añade las piedras conseguidas por cada equipo.",
      accent: game,
      html: participants + golds + modalActions("Guardar ronda"),
      onSubmit: function (form) { submitRound(form, game); }
    });
  }

  function openSubastaModal() {
    var game = currentGame();
    var options = match.participants.map(function (participant) {
      return '<option value="' + participant.id + '">' + escapeHtml(participant.name) + "</option>";
    }).join("");

    openModal({
      eyebrow: game.name,
      title: "Ronda " + (match.round + 1),
      description: "La subasta se adjudica al subastador si cumple, o al equipo contrario si falla.",
      accent: game,
      html: [
        '<label class="field"><span>Equipo que ganó la subasta</span>',
          '<span class="select-wrap"><select class="select" name="bidder">', options, "</select></span>",
        "</label>",
        field("bid", "Puntos subastados", "Cantidad", "numeric"),
        field("achieved", "Puntos logrados por ese equipo", "Resultado", "numeric"),
        modalActions("Guardar ronda")
      ].join(""),
      onSubmit: submitSubasta
    });
  }

  function parseInteger(value) {
    var normalized = String(value == null ? "" : value).trim();
    if (!/^-?\d+$/.test(normalized)) throw new Error("Introduce números enteros");
    var number = Number(normalized);
    if (!Number.isSafeInteger(number)) throw new Error("El número es demasiado grande");
    return number;
  }

  function normalizeWord(value) {
    return String(value || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function submitRound(form, game) {
    var data = new FormData(form);

    try {
      if (game.id === "pocha") {
        var multiplier = data.get("golds") ? 2 : 1;
        var deltas = {};
        match.participants.forEach(function (participant) {
          var declared = parseInteger(data.get("declared-" + participant.id));
          var achieved = parseInteger(data.get("achieved-" + participant.id));
          if (declared < 0 || achieved < 0) throw new Error("Las bazas no pueden ser negativas");
          deltas[participant.id] = (declared === achieved
            ? 10 + 5 * achieved
            : -5 * Math.abs(declared - achieved)) * multiplier;
        });
        commitRound(function () {
          match.participants.forEach(function (participant) { participant.score += deltas[participant.id]; });
        });
      } else if (game.id === "mus") {
        var stones = {};
        match.participants.forEach(function (participant) {
          var value = parseInteger(data.get("points-" + participant.id));
          if (value < 0 || value > 8) throw new Error("Introduce entre 0 y 8 piedras");
          stones[participant.id] = value;
        });
        commitRound(function () {
          match.participants.forEach(function (participant) { participant.score += stones[participant.id]; });
          var leader = match.participants.reduce(function (best, participant) {
            return participant.score > best.score ? participant : best;
          });
          if (leader.score >= 40) match.winnerId = leader.id;
        });
      } else {
        submitChinchon(data);
      }
    } catch (error) {
      setModalError(error.message || "Revisa todos los campos");
    }
  }

  function submitSubasta(form) {
    var data = new FormData(form);
    try {
      if (match.participants.length !== 2) throw new Error("La Subasta necesita dos equipos");
      var bid = parseInteger(data.get("bid"));
      var achieved = parseInteger(data.get("achieved"));
      if (bid <= 0) throw new Error("La subasta debe ser mayor que cero");
      if (achieved < 0) throw new Error("El resultado no puede ser negativo");
      var bidderId = data.get("bidder");
      var bidderIndex = match.participants.findIndex(function (participant) { return participant.id === bidderId; });
      if (bidderIndex < 0) throw new Error("Selecciona el equipo subastador");
      var recipientIndex = achieved >= bid ? bidderIndex : 1 - bidderIndex;
      commitRound(function () {
        match.participants[recipientIndex].score += bid;
      });
    } catch (error) {
      setModalError(error.message || "Revisa los datos de la subasta");
    }
  }

  function submitChinchon(data) {
    var declaredWinners = match.participants.filter(function (participant) {
      return normalizeWord(data.get("points-" + participant.id)) === "chinchon";
    });

    if (declaredWinners.length > 1) throw new Error("Solo puede declararse un Chinchón");

    if (declaredWinners.length === 1) {
      commitRound(function () {
        match.winnerId = declaredWinners[0].id;
      });
      return;
    }

    var points = {};
    match.participants.forEach(function (participant) {
      var value = parseInteger(data.get("points-" + participant.id));
      if (value !== -10 && (value < 0 || value > 100)) {
        throw new Error("Usa −10 o un valor entre 0 y 100");
      }
      points[participant.id] = value;
    });

    commitRound(function () {
      match.participants.forEach(function (participant) { participant.score += points[participant.id]; });
    });
  }

  function snapshot() {
    var scores = {};
    match.participants.forEach(function (participant) { scores[participant.id] = participant.score; });
    return { round: match.round, winnerId: match.winnerId, scores: scores };
  }

  function commitRound(change) {
    match.history.push(snapshot());
    if (match.history.length > 50) match.history.shift();
    change();
    match.round += 1;
    saveMatch();
    closeModal();
    renderScore();
    showToast("Ronda guardada");
  }

  function undoRound() {
    if (!match.history.length) {
      showToast("Todavía no hay rondas que deshacer");
      return;
    }
    var previous = match.history.pop();
    match.round = previous.round;
    match.winnerId = previous.winnerId || null;
    match.participants.forEach(function (participant) {
      participant.score = Number(previous.scores[participant.id]) || 0;
    });
    saveMatch();
    closeModal();
    renderScore();
    showToast("Última ronda deshecha");
  }

  function showOptions() {
    var game = currentGame();
    openModal({
      eyebrow: game.name,
      title: "Opciones de partida",
      description: "Gestiona el marcador actual.",
      accent: game,
      html: [
        '<div class="modal__actions modal__actions--stack">',
          '<button class="button button--secondary" type="button" data-option="undo" ', match.history.length ? "" : "disabled", '>↶ Deshacer última ronda</button>',
          '<button class="button button--secondary" type="button" data-option="reset">Reiniciar puntuaciones</button>',
          '<button class="button button--danger" type="button" data-option="finish">Terminar partida</button>',
        "</div>"
      ].join("")
    });

    var undo = modalForm.querySelector('[data-option="undo"]');
    undo.addEventListener("click", undoRound);
    modalForm.querySelector('[data-option="reset"]').addEventListener("click", confirmReset);
    modalForm.querySelector('[data-option="finish"]').addEventListener("click", confirmFinish);
  }

  function confirmReset() {
    var game = currentGame();
    openConfirm(
      "Reiniciar marcador",
      "Todas las puntuaciones volverán a cero. Podrás deshacerlo después.",
      "Reiniciar",
      function () {
        match.history.push(snapshot());
        match.participants.forEach(function (participant) { participant.score = 0; });
        match.round = 0;
        match.winnerId = null;
        saveMatch();
        closeModal();
        renderScore();
        showToast("Marcador reiniciado");
      },
      game
    );
  }

  function confirmFinish() {
    var game = currentGame();
    openConfirm(
      "Terminar partida",
      "Se eliminará el marcador guardado de este dispositivo.",
      "Terminar",
      function () {
        match = null;
        localStorage.removeItem(STORAGE_KEY);
        screen = "home";
        closeModal();
        render();
        showToast("Partida terminada");
      },
      game,
      true
    );
  }

  function openConfirm(title, description, label, action, game, danger) {
    openModal({
      eyebrow: "Confirmación",
      title: title,
      description: description,
      accent: game,
      html: [
        '<div class="modal__actions">',
          '<button class="button button--secondary" type="button" data-close-modal>Cancelar</button>',
          '<button class="button ', danger ? "button--danger" : "", '" type="submit">', label, "</button>",
        "</div>"
      ].join(""),
      onSubmit: action
    });
  }

  function openModal(options) {
    modalEyebrow.textContent = options.eyebrow || "";
    modalTitle.textContent = options.title || "";
    modalDescription.textContent = options.description || "";
    modalForm.innerHTML = options.html || "";
    var accent = options.accent || currentGame();
    modalSheet.style.setProperty("--accent", accent.accent || "#147052");
    modalSheet.style.setProperty("--accent-dark", accent.accentDark || "#0a3d31");
    modalSheet.style.setProperty("--soft", accent.soft || "#e9f3ee");
    modal.hidden = false;
    document.body.style.overflow = "hidden";

    modalForm.onsubmit = function (event) {
      event.preventDefault();
      setModalError("");
      if (options.onSubmit) options.onSubmit(modalForm);
    };

    window.setTimeout(function () {
      var input = modalForm.querySelector("input:not([type=checkbox]), select, button");
      if (input) input.focus({ preventScroll: true });
    }, 120);
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modalForm.innerHTML = "";
    modalForm.onsubmit = null;
    document.body.style.overflow = "";
  }

  function setModalError(message) {
    var error = modalForm.querySelector(".modal__error");
    if (!error) return;
    error.textContent = message;
    error.hidden = !message;
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toastElement.textContent = message;
    toastElement.classList.add("is-visible");
    toastTimer = window.setTimeout(function () {
      toastElement.classList.remove("is-visible");
    }, 2400);
  }

  async function installApp() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      var choice = await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      if (choice.outcome === "accepted") showToast("Tanteo se está instalando");
      return;
    }

    openModal({
      eyebrow: "Instalar en iPhone",
      title: "Tanteo en tu pantalla de inicio",
      description: "La instalación se hace desde Safari y solo tarda unos segundos.",
      accent: GAMES.pocha,
      html: [
        '<div class="install-steps">',
          '<div class="install-step"><div><strong>Abre esta página en Safari</strong><p>El menú de instalación de iPhone está disponible desde Safari.</p></div></div>',
          '<div class="install-step"><div><strong>Pulsa Compartir</strong><p>Toca el icono del cuadrado con una flecha hacia arriba.</p></div></div>',
          '<div class="install-step"><div><strong>Añadir a pantalla de inicio</strong><p>Busca esa opción y activa «Abrir como app web».</p></div></div>',
          '<div class="install-step"><div><strong>Confirma la instalación</strong><p>Comprueba el nombre «Tanteo» y pulsa Añadir.</p></div></div>',
        "</div>",
        '<button class="button button--full" type="button" data-close-modal>Entendido</button>'
      ].join("")
    });
  }

  function saveMatch() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(match));
    } catch (error) {
      showToast("No se pudo guardar la partida");
    }
  }

  function loadMatch() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (!saved || !GAMES[saved.gameId] || !Array.isArray(saved.participants) || saved.participants.length < 2) {
        return null;
      }
      saved.round = Number(saved.round) || 0;
      saved.history = Array.isArray(saved.history) ? saved.history : [];
      saved.participants = saved.participants.map(function (participant, index) {
        return {
          id: participant.id || participantId(index),
          name: String(participant.name || "Jugador " + (index + 1)),
          score: Number(participant.score) || 0
        };
      });
      saved.winnerId = saved.participants.some(function (participant) {
        return participant.id === saved.winnerId;
      }) ? saved.winnerId : null;
      return saved;
    } catch (error) {
      return null;
    }
  }

  backButton.addEventListener("click", function () {
    if (screen === "setup") {
      screen = "home";
    } else if (screen === "score") {
      screen = "home";
    }
    render();
  });

  modal.addEventListener("click", function (event) {
    if (event.target.closest("[data-close-modal]")) closeModal();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredInstallPrompt = event;
  });

  window.addEventListener("appinstalled", function () {
    deferredInstallPrompt = null;
    showToast("Tanteo instalado");
  });

  window.addEventListener("offline", function () {
    showToast("Sin conexión · Tanteo sigue funcionando");
  });

  if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js").catch(function () {
        // La app sigue funcionando aunque el navegador no admita service workers.
      });
    });
  }

  render();
}());

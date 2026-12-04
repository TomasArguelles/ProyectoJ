let teams = [];
let screens = [];
let index = 0;
let currentTeam = null;

const $ = (id) => document.getElementById(id);

async function loadTeamCatalog() {
  const selectorError = $("selectorError");

  try {
    const response = await fetch("JSON/equipos.json");
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!Array.isArray(data.teams)) {
      throw new Error("El catálogo no contiene una lista válida de equipos.");
    }

    teams = data.teams;
    renderTeamSelector();

    // Recupera el equipo elegido durante esta pestaña/sesión.
    const savedTeamId = sessionStorage.getItem("jincanaTeam");
    const savedTeam = teams.find((team) => team.id === savedTeamId);
    if (savedTeam) {
      await selectTeam(savedTeam);
    }
  } catch (error) {
    console.error("No se pudo cargar el catálogo de equipos:", error);
    selectorError.textContent =
      "No se ha podido cargar la lista de equipos. Comprueba que JSON/equipos.json existe y que la página se sirve mediante HTTP/HTTPS.";
    selectorError.classList.remove("hidden");
  }
}

function renderTeamSelector() {
  const teamList = $("teamList");
  teamList.replaceChildren();

  teams.forEach((team) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "team-button";
    button.textContent = team.name;
    button.addEventListener("click", () => selectTeam(team));
    teamList.appendChild(button);
  });
}

async function selectTeam(team) {
  const selectorError = $("selectorError");
  selectorError.classList.add("hidden");

  try {
    const response = await fetch(`JSON/${encodeURIComponent(team.file)}`);
    if (!response.ok) {
      throw new Error(`No se pudo cargar ${team.file} (HTTP ${response.status})`);
    }

    const data = await response.json();
    if (!Array.isArray(data.screens) || data.screens.length === 0) {
      throw new Error(`${team.file} no contiene pruebas en "screens".`);
    }

    currentTeam = team;
    screens = data.screens;
    index = 0;
    sessionStorage.setItem("jincanaTeam", team.id);

    $("teamName").textContent = team.name;
    $("teamSelector").classList.add("hidden");
    $("container").classList.remove("hidden");
    render();
  } catch (error) {
    console.error("Error cargando el equipo:", error);
    selectorError.textContent =
      `No se ha podido cargar ${team.name}. Comprueba que existe el archivo JSON/${team.file} y que su contenido es JSON válido.`;
    selectorError.classList.remove("hidden");
  }
}

function render() {
  const screen = screens[index];
  if (!screen) return;

  $("title").textContent = screen.title ?? "";
  $("text").textContent = screen.text ?? "";
  $("image").src = screen.image ?? "";
  $("image").alt = screen.title ?? "Imagen de la prueba";

  const input = $("passInput");
  const button = $("goBtn");
  const hintButton = $("hintBtn");
  const hintImage = $("hintImg");

  $("errorMsg").classList.add("hidden");
  input.value = "";
  input.classList.remove("shake");
  hintImage.classList.add("hidden");

  hintButton.style.display = screen.hint ? "inline-block" : "none";
  hintImage.src = screen.hint ?? "";

  // Una prueba con pass null es una pantalla informativa/final.
  const requiresPassword = screen.pass !== null && screen.pass !== undefined;
  input.style.display = requiresPassword ? "inline-block" : "none";
  button.style.display = requiresPassword ? "inline-block" : "none";
}

function checkPassword() {
  const input = $("passInput");
  const message = $("errorMsg");
  const requiredPassword = screens[index].pass;

  if (input.value === requiredPassword) {
    message.classList.add("hidden");
    input.classList.remove("shake");
    index += 1;

    if (index < screens.length) {
      render();
    }
  } else {
    message.textContent =
      "Uh oh, pregunta a Tomás si lo has escrito bien o vuelve a darle otra vuelta ;3";
    message.classList.remove("hidden");

    input.classList.remove("shake");
    void input.offsetWidth;
    input.classList.add("shake");
  }
}

function changeTeam() {
  sessionStorage.removeItem("jincanaTeam");
  currentTeam = null;
  screens = [];
  index = 0;

  $("container").classList.add("hidden");
  $("teamSelector").classList.remove("hidden");
  $("errorMsg").classList.add("hidden");
  $("selectorError").classList.add("hidden");
}

$("goBtn").addEventListener("click", checkPassword);
$("passInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") checkPassword();
});

$("hintBtn").addEventListener("click", () => {
  $("hintImg").classList.remove("hidden");
  $("hintBtn").style.display = "none";
});

$("changeTeamBtn").addEventListener("click", changeTeam);

loadTeamCatalog();

let teams = [];
let screens = [];
let index = 0;
let currentTeam = null;

const $ = (id) => document.getElementById(id);
const PROJECT_BASE = new URL("./", document.baseURI);

function projectFile(path) {
  return new URL(path, PROJECT_BASE).toString();
}

function showSelectorError(message) {
  const error = $("selectorError");
  error.textContent = message;
  error.classList.remove("hidden");
}

async function loadTeamCatalog() {
  const loading = $("loadingTeams");
  const teamList = $("teamList");

  try {
    const response = await fetch(projectFile("JSON/equipos.json"), { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al solicitar JSON/equipos.json`);
    }

    const data = await response.json();
    if (!Array.isArray(data.teams) || data.teams.length === 0) {
      throw new Error('El archivo JSON/equipos.json no contiene una lista "teams" válida.');
    }

    teams = data.teams;
    renderTeamSelector();
    loading.classList.add("hidden");

    const savedTeamId = sessionStorage.getItem("jincanaTeam");
    const savedTeam = teams.find((team) => team.id === savedTeamId);
    if (savedTeam) await selectTeam(savedTeam);
  } catch (error) {
    console.error("No se pudo cargar el catálogo de equipos:", error);
    loading.classList.add("hidden");
    // Los botones de respaldo del HTML siguen disponibles y permiten continuar.
    document.querySelectorAll("#teamList [data-file]").forEach((button) => {
      button.addEventListener("click", () => {
        selectTeam({
          id: button.dataset.file,
          name: button.dataset.name,
          file: button.dataset.file
        });
      }, { once: true });
    });
    showSelectorError(
      `No se ha podido leer JSON/equipos.json (${error.message}). Se muestran las opciones de respaldo; revisa que el archivo esté subido en la carpeta JSON con ese nombre exacto.`
    );
  }
}

function renderTeamSelector() {
  const teamList = $("teamList");
  teamList.replaceChildren();

  teams.forEach((team) => {
    if (!team || !team.id || !team.name || !team.file) {
      console.warn("Entrada de equipo incompleta:", team);
      return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.className = "team-button";
    button.textContent = team.name;
    button.addEventListener("click", () => selectTeam(team));
    teamList.appendChild(button);
  });

  if (!teamList.children.length) {
    showSelectorError("No hay equipos válidos en JSON/equipos.json.");
  }
}

async function selectTeam(team) {
  $("selectorError").classList.add("hidden");

  try {
    const response = await fetch(projectFile(`JSON/${team.file}`), { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status} al solicitar JSON/${team.file}`);
    }

    const data = await response.json();
    if (!Array.isArray(data.screens) || data.screens.length === 0) {
      throw new Error(`${team.file} no contiene una lista "screens" válida.`);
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
    showSelectorError(
      `No se ha podido cargar ${team.name}: ${error.message}. Comprueba que el archivo existe dentro de JSON/.`
    );
  }
}

function render() {
  const screen = screens[index];
  if (!screen) return;

  $("title").textContent = screen.title ?? "";
  $("text").textContent = screen.text ?? "";
  $("image").src = screen.image ? projectFile(screen.image) : "";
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
  hintImage.src = screen.hint ? projectFile(screen.hint) : "";

  const requiresPassword = screen.pass !== null && screen.pass !== undefined;
  input.style.display = requiresPassword ? "inline-block" : "none";
  button.style.display = requiresPassword ? "inline-block" : "none";
}

function checkPassword() {
  const input = $("passInput");
  const message = $("errorMsg");
  const requiredPassword = screens[index]?.pass;

  if (input.value === requiredPassword) {
    message.classList.add("hidden");
    input.classList.remove("shake");
    index += 1;
    if (index < screens.length) render();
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

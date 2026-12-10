import "./components/globals/global.css";
import { mount } from "svelte";
import App from "./App.svelte";
import TasksApp from "./components/tasks/TasksApp.svelte";

// MIGRATION-TEMP: dark while legacy screens remain. Final default decided in Phase 5.
document.documentElement.dataset.theme = "dark";

// The Tasks window loads the same bundle with ?window=tasks.
const isTasksWindow = new URLSearchParams(location.search).get("window") === "tasks";

const app = mount(isTasksWindow ? TasksApp : App, { target: document.getElementById("app")! });

export default app;

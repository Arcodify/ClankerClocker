import { mount } from "svelte";
import BrandKit from "./BrandKit.svelte";

// Entry for the dev-only /brand-kit page (see brand-kit.html at the project root).
export default mount(BrandKit, { target: document.getElementById("app")! });

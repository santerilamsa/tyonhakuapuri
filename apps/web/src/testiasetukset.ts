import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library siivoaa renderöinnit itse vain, jos testikehys tarjoaa globaalit afterEach-kutsut.
afterEach(() => cleanup());

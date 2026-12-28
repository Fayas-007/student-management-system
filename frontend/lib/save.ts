import { api } from "./api";

// Creates (POST) without an id, updates (PUT) with one.
export function save<T>(path: string, id: number | undefined, body: unknown) {
  return api<T>(id === undefined ? path : `${path}/${id}`, {
    method: id === undefined ? "POST" : "PUT",
    body: JSON.stringify(body),
  });
}

export function remove(path: string) {
  return api<null>(path, { method: "DELETE" });
}

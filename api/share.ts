import { sharePage } from "./_share.js";

export function GET(request: Request) {
  return sharePage(request);
}

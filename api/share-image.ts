import { shareImage } from "./_share.js";

export function GET(request: Request) {
  return shareImage(request);
}

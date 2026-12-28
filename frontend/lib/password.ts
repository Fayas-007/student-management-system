// Without letters and digits that look alike, such as l and 1.
const LETTERS = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// A first password that is easy to read out or write on paper, like "hT7m-Kx3p-9wQd".
export function makePassword() {
  // 256 is no multiple of the number of letters: bytes above the last full round are not used.
  const limit = 256 - (256 % LETTERS.length);
  let text = "";

  while (text.length < 12) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte < limit) text += LETTERS[byte % LETTERS.length];
  }

  return text.match(/.{4}/g)!.join("-");
}

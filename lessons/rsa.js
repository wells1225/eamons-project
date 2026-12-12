'use strict';

const rsa = {
  title: 'RSA encryption',
  description: 'How can Alice send Bob a number using a key everyone can see?',
  parameters: ['Bob’s private primes · p = 5, q = 11'],
  people: {
    alice: { input: { id: 'm', label: 'Message m', min: 0, max: 54, initial: 7 }, rows: ['Key', 'Sent c'] },
    bob: { fixed: { label: 'Private d', value: 27 }, rows: ['Received c', 'Message m'] },
  },
  trace({ m }) {
    const n = 5 * 11;
    const e = 3;
    const d = 27;
    const key = `${n}, ${e}`;
    const ciphertext = m ** e % n;
    const recovered = Number(BigInt(ciphertext) ** BigInt(d) % BigInt(n));
    return [
      {
        title: 'Bob builds the modulus',
        explanation: 'Bob keeps p and q private. He multiplies them to get the public modulus n. Alice can send any whole number smaller than n, including zero.',
        formula: 'n = p × q',
        calculation: `5 × 11 = ${n}`,
        alice: [null, null], bob: [null, null],
      },
      {
        title: 'Check Bob’s exponents',
        explanation: 'Bob pairs public e = 3 with private d = 27. Their product is 81, one more than twice 40. This lets the second power undo the first modulo 55.',
        formula: '(p − 1)(q − 1) = 4 × 10 = 40',
        calculation: '3 × 27 mod 40 = 1',
        alice: [null, null], bob: [null, null],
      },
      {
        title: 'Bob shares his public key',
        explanation: 'Bob sends the modulus and public exponent to Alice. He keeps the two primes and his private exponent on his side.',
        formula: 'Public key (n, e)',
        calculation: `(${key})`,
        message: { from: 'bob', symbol: '(n, e)', text: key },
        alice: [key, null], bob: [null, null],
      },
      {
        title: 'Alice sends the ciphertext',
        explanation: ciphertext === m
          ? 'The ciphertext matches the message. Anyone reading the arrow can see what Alice sent. This number encrypts to itself.'
          : 'Alice raises her message to the public exponent. Dividing by 55 leaves the remainder she sends, called the ciphertext.',
        formula: 'c = m^e mod n',
        calculation: `${m}^${e} mod ${n} = ${ciphertext}`,
        message: { from: 'alice', symbol: 'c', text: `c = ${ciphertext}` },
        alice: [key, ciphertext], bob: [ciphertext, null],
      },
      {
        title: 'Bob reads the message',
        explanation: `Bob raises the ciphertext to his private exponent and takes the remainder. He recovers Alice’s original message, ${recovered}.`,
        experiment: { id: 'm', value: ciphertext === m ? 7 : 11, prompt: ciphertext === m ? 'Try a different message' : 'Which messages stay unchanged?' },
        formula: 'm = c^d mod n',
        calculation: `${ciphertext}^${d} mod ${n} = ${recovered}`,
        alice: [key, ciphertext], bob: [ciphertext, recovered],
      },
    ];
  },
};

if (typeof module !== 'undefined') module.exports = rsa;

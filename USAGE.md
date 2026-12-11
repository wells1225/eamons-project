# Try Eamon’s Cipher Lab

On Windows, [download the launcher](README.md#run-on-windows) and open it. If you have the source files, open `index.html` in a modern browser with JavaScript enabled. Keep `assets`, `lessons`, `lab.js`, and `styles.css` beside it. The lessons work offline without a server or installation.

Use invented numbers only. The lab shows both participants’ private values so you can follow the arithmetic. These textbook examples cannot protect real data.

## Agree on a number

1. Open **Diffie–Hellman**. Alice and Bob use the same public prime 23 and base 5.
2. Select the dashed **A** arrow. Alice sends 8. Select **B** to see Bob send 19.
3. Choose step 5 in **Math explorer**. Both sides show 2. The shared number never crossed the public channel.
4. Change Alice’s **Private a** from 6 to 7. The old results disappear. Press **Play** to see 17 and 19 cross the channel. Both sides now get 15.
5. Set **Private a** to 1. Choose step 5 again. Both sides get 19, the number Bob already sent. Anyone watching the channel can see that number.

## Send a number

1. Choose **RSA**. Alice starts with a message, 7. The lab shows Bob’s private primes 5 and 11 so you can check the math.
2. Choose step 3. Bob sends his public key, the pair 55 and 3.
3. Move to step 4. Alice sends the ciphertext 13. In the equation, “mod 55” means take the remainder after division by 55.
4. Move to step 5. Bob uses his private exponent 27 to recover 7. Try another message from 0 through 54.

## Use the controls

- Select an arrow or a numbered step to pause and inspect its calculation. Solid arrows show sent values.
- Outside a text field, press **←** or **→** to move one step. Press **Space** on the page to play or pause. On a focused button, **Space** activates that button.
- Press **Reset** to rewind and keep your values. Switching lessons or reloading restores the starting values.
- Enter whole numbers in the ranges shown. Fix a highlighted field to resume the lesson.
- Use **How to use** for a reminder. Press **Escape** to close it.

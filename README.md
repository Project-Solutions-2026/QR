# QR

Make QR codes for links, Wi-Fi and contact details, and read the QR code in any picture. QR is an app for [Solutions Hub](https://github.com/Project-Solutions-2026/Solutions-Hub).

![QR in Solutions Hub](screenshot.png)

## Videos

How to use it (59 s):

https://github.com/user-attachments/assets/46c29bec-ed50-44b4-9d47-6b8db7979bcf

Promo (32 s):

https://github.com/user-attachments/assets/a9896d18-53b2-4b0f-94c4-723fd5bc0c6a

## Install it

You need Solutions Hub 0.3 or newer. In the hub, go to Home, Community app, Add from GitHub, and paste:

```
https://github.com/Project-Solutions-2026/QR
```

## How to use it

**Make a code.** Choose what it's for:

- **Link or text:** a web address, or any short text.
- **Wi-Fi:** the network name and password. Phones that scan it join the network without anyone typing the password. Anyone who sees the code can join, so only show it to people you'd give the password to.
- **Contact:** a name, phone number, email, organisation and website. Phones that scan it offer to save the contact.

The code appears as you type. Each one is read back before you can save it, so you'll never save a code that doesn't scan. Save it as a PNG, in three sizes up to one big enough for printing, or as an SVG, which stays sharp at any size.

**Read a code.** Press Choose an image and pick a picture with a QR code in it, such as a screenshot or a photo. QR finds the code anywhere in the picture and shows what's in it in plain words. Links are shown in full before you open them, because a QR code is an easy way to hide a fake website. Wi-Fi codes show the network and password, with a button to copy the password.

## What it uses

- **Files:** only the ones you pick each time (pictures to read, codes to save).
- **Saved data:** none.
- **Internet:** none. A link from a code only opens in your browser if you press Open link, and the hub asks you first.

## How it works

- Codes are made with [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, under the MIT licence (its notice is at the top of `qrcode.js`), using medium error correction, which suits screens and print.
- Codes are read with [jsQR](https://github.com/cozmo/jsQR) by Cosmo Wolfe and Jefff Nelson, under the Apache 2.0 licence (see [jsQR-LICENSE.txt](jsQR-LICENSE.txt)).
- Wi-Fi codes use the standard `WIFI:` format and contacts use vCard 3.0, which phone cameras understand.

QR Code is a registered trademark of DENSO WAVE INCORPORATED.

## Licence

MIT. See [LICENSE](LICENSE). The two libraries keep their own licences, listed above.

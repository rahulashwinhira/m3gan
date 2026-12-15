# M3GAN

A companion site for the AI Stories trophy. The printed QR code contains the
GitHub Pages address for this repository. Keep the account and repository name
stable so the printed code keeps working.

Edit `index.html` to change what visitors see. To send scans to a different
website, replace the contents of `index.html` with a redirect and a clickable
fallback. Substitute the same full destination URL in both places.

The article text is in `index.html`. The hero starts with the printed trophy
and automatically plays a short turn and transformation, independently of
scrolling. The animation is the transparent `assets/m3gan-autoplay.webp`,
rendered from the 3D frames in `assets/morph`; an MP4 is the fallback.
Reduced-motion visitors see the final still without motion.
The front of the animated base uses the same movie-style 3D lettering as the
printable trophy.

On desktop, the rainbow lens magnifies text and reveals photographs and the
finished M3GAN in their natural colors at their original size. An accent-color
picker changes the text color. On phones and
touch-first devices, photos appear in color while the text and opening M3GAN
remain monochrome, and the lens is hidden.
Other motion previews keep the same essay and can be opened with
`?motion=depth`, `?motion=lens`, `?motion=autonomy`, or `?motion=memory`.
The interaction behavior and styling are in `motion-preview.js` and
`motion-preview.css`.

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>M3GAN</title>
  <meta http-equiv="refresh" content="0; url=https://example.org/new-page">
</head>
<body>
  <p><a href="https://example.org/new-page">Continue to the project</a></p>
</body>
</html>
```

GitHub Pages publishes from the root of `main`. GitHub currently offers Pages
hosting for public repositories on GitHub Free. The QR image itself is a
static image and has no subscription, account, scan limit, or expiration.

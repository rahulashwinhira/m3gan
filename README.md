# M3GAN

A companion site for the AI Stories trophy. The printed QR code contains the
GitHub Pages address for this repository. Keep the account and repository name
stable so the printed code keeps working.

Edit `index.html` to change what visitors see. To send scans to a different
website, replace the contents of `index.html` with a redirect and a clickable
fallback. Substitute the same full destination URL in both places.

The article text is in `index.html`. The hero starts with the printed trophy.
Clicking or tapping the figure (or the play button) plays a short turn and
transformation, independently of scrolling. Visitors can pause or replay it.
The animation is `assets/m3gan-transformation.mp4`, rendered from the 3D frames
in `assets/morph`. Reduced-motion visitors can switch between the two stills.
The front of the animated base uses the same movie-style 3D lettering as the
printable trophy.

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

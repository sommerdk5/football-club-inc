# Club grounds artwork — originality and licence

The club-grounds map is a mixture of two kinds of original artwork made for Football Club Inc:

1. Procedural SVG geometry (components/Grounds*.tsx, GroundsArt.tsx, StadiumArt.tsx,
   OfficeArt.tsx, ClubBrand.tsx, IsometricSprite.tsx) drawn at runtime with
   react-native-svg primitives: pitches, stands, crowds, players, paths, planting,
   early-stage buildings, signage, club crests and names, and the fallback for every sprite.
2. Original AI-generated individual PNG sprites in assets/grounds/ (the later-stage
   clubhouse, each office building, headquarters, and a tree and a blossom tree),
   generated for this project as one atlas and cropped/optimized locally.

No sprite is traced from, or cropped out of, any reference or concept image, and no
concept or scene image is used as a map background. Stands and floodlights are SVG only.
Crests, club names and signage are always drawn in code, never baked into images.
Copyright the Football Club Inc authors; distributed under the app's own licence.

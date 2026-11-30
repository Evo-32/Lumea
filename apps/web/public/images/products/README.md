Drop real product photos here, named after the product slug, e.g.

  radiance-nectar-serum.jpg

then set `imageUrl` for that product in the database (or in apps/api/prisma/catalog.json and re-run the seed):

  "imageUrl": "/images/products/radiance-nectar-serum.jpg"

Until a product has an imageUrl, the site draws an illustrated placeholder bottle in its place.
Square images (1:1), at least 800×800px, work best.

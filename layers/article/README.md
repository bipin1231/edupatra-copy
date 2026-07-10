# Article Form

## Feature Image

Image shown for an article in article list and social media sharing cards.

- User can manually upload an image. This updates the internal `featureImageSource` to `Upload`.
- If not manually uploaded, the feature image is automatically detected. If header image is set, it is used. If not, the first image in the content is used. `featureImageSource` is set to `Header` or `Content` accordingly. Else, it is set to `None`.
- Priority: Upload > Header > Content
- If `featureImageSource` is `Content`, updating the content will automatically update the feature image.
- If `featureImageSource` is `Header`, updating the header image will automatically update the feature image.

## Excerpt

- Excerpt can be manually set or auto-generated.
- When auto-generating, the excerpt is generated from the first 150 characters of the content.
- When manually setting, the excerpt is set to the value entered.
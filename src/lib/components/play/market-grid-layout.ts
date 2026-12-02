/** Largest card tops that fit the existing market rectangle in two or three rows. */
export function marketGridLayout(count: number, width: number, height: number, previewWidth = 0) {
  const gapX = 3, gapY = 4, padding = 2;
  const choices = ([2, 3] as const).map(rows => {
    const columns = Math.max(1, Math.ceil(count / rows));
    const cardWidth = Math.max(1, Math.min(
      (width - padding * 2 - gapX * (columns - 1)) / columns,
      // Reserve room at phone edges so enlarged cards can keep their anchor.
      previewWidth && columns > 1 ? (width - padding * 2 - previewWidth - gapX * (columns - 1)) / (columns - 1) : Infinity,
      (height - padding * 2 - gapY * (rows - 1)) / (rows * 0.7)
    ));
    return { rows, columns, cardWidth };
  });
  return choices[1].cardWidth > choices[0].cardWidth ? choices[1] : choices[0];
}

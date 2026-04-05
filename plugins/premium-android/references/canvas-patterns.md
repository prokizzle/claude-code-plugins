# Compose Canvas Patterns

Production-ready patterns for Compose `Canvas` — custom drawing, data visualisation, interactive sketching, and animation. Canvas is the default choice for custom 2D rendering in Jetpack Compose.

---

## DrawScope API

### Basic Drawing

```kotlin
Canvas(modifier = Modifier.fillMaxSize()) {
    // Lines
    drawLine(
        color = Color.Blue,
        start = Offset(0f, size.height),
        end = Offset(size.width / 2, 0f),
        strokeWidth = 4f
    )

    // Circles
    drawCircle(
        color = Color.Red,
        radius = 40f,
        center = Offset(size.width / 2, size.height / 2)
    )

    // Paths
    val path = Path().apply {
        moveTo(0f, size.height)
        lineTo(size.width / 2, 0f)
        lineTo(size.width, size.height)
        close()
    }
    drawPath(path = path, color = Color.Blue)
    drawPath(path = path, color = Color.Black, style = Stroke(width = 2f))

    // Images
    drawImage(
        image = imageBitmap,
        topLeft = Offset(size.width / 2 - imageBitmap.width / 2f, 0f)
    )

    // Text (requires TextMeasurer)
    drawText(
        textMeasurer = textMeasurer,
        text = "Label",
        topLeft = Offset(size.width / 2, size.height - 32f)
    )
}
```

### Transforms and Clipping

```kotlin
Canvas(modifier = Modifier.fillMaxSize()) {
    withTransform({
        translate(left = size.width / 2, top = size.height / 2)
        rotate(degrees = 45f)
        clipPath(Path().apply { addOval(Rect(-50f, -50f, 50f, 50f)) })
    }) {
        drawRect(
            color = Color.Red,
            topLeft = Offset(-60f, -60f),
            size = Size(120f, 120f)
        )
    }
}
```

### Blend Modes and Alpha

```kotlin
Canvas(modifier = Modifier.fillMaxSize()) {
    drawCircle(
        color = Color.Orange.copy(alpha = 0.6f),
        radius = 80f,
        center = center,
        blendMode = BlendMode.Multiply
    )
}
```

---

## Text in Canvas

`drawText` requires a `TextMeasurer` created outside the `Canvas` lambda:

```kotlin
val textMeasurer = rememberTextMeasurer()

Canvas(modifier = Modifier.fillMaxSize()) {
    val layout = textMeasurer.measure(
        text = AnnotatedString("Dashboard"),
        style = TextStyle(fontSize = 14.sp, color = Color.Black)
    )
    drawText(
        textLayoutResult = layout,
        topLeft = Offset(16f, 16f)
    )
}
```

Cache the `measure()` result with `remember` when the text is static — measuring is expensive.

---

## Interactive Drawing

### pointerInput + Canvas

```kotlin
data class Stroke(val points: List<Offset>, val color: Color, val width: Float)

@Composable
fun SketchCanvas() {
    var strokes by remember { mutableStateOf(listOf<Stroke>()) }
    var currentPoints by remember { mutableStateOf(listOf<Offset>()) }

    Canvas(
        modifier = Modifier
            .fillMaxSize()
            .pointerInput(Unit) {
                detectDragGestures(
                    onDragStart = { offset ->
                        currentPoints = listOf(offset)
                    },
                    onDrag = { change, _ ->
                        currentPoints = currentPoints + change.position
                    },
                    onDragEnd = {
                        val newStroke = Stroke(currentPoints, Color.Black, 4f)
                        strokes = strokes + newStroke  // immutable append
                        currentPoints = emptyList()
                    }
                )
            }
    ) {
        for (stroke in strokes) {
            val path = Path().apply {
                stroke.points.forEachIndexed { i, pt ->
                    if (i == 0) moveTo(pt.x, pt.y) else lineTo(pt.x, pt.y)
                }
            }
            drawPath(path, stroke.color, style = Stroke(width = stroke.width, cap = StrokeCap.Round))
        }
        // Draw current stroke in progress
        if (currentPoints.size > 1) {
            val path = Path().apply {
                currentPoints.forEachIndexed { i, pt ->
                    if (i == 0) moveTo(pt.x, pt.y) else lineTo(pt.x, pt.y)
                }
            }
            drawPath(path, Color.Black, style = Stroke(width = 4f, cap = StrokeCap.Round))
        }
    }
}
```

### Hit Testing

Canvas does not provide built-in hit testing. Maintain a parallel data structure:

```kotlin
fun elementAt(point: Offset): ChartElement? =
    elements.firstOrNull { it.bounds.contains(point) }
```

Attach `pointerInput` to the Canvas and resolve tap coordinates against your model.

---

## Modifier.drawBehind and drawWithContent

### drawBehind — Background Effects

```kotlin
Box(
    modifier = Modifier
        .size(200.dp)
        .drawBehind {
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0x336200EE), Color.Transparent),
                    radius = size.minDimension / 2
                )
            )
        }
) {
    Text("Hello")
}
```

Use `drawBehind` for decorative backgrounds without adding a Canvas composable.

### drawWithContent — Overlay Effects

```kotlin
Box(
    modifier = Modifier
        .fillMaxSize()
        .drawWithContent {
            drawContent()
            // draw overlay on top
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(Color.Transparent, Color.Black.copy(alpha = 0.5f))
                )
            )
        }
)
```

---

## Data Visualisation Patterns

### Line Chart

```kotlin
Canvas(modifier = Modifier.fillMaxSize()) {
    if (dataPoints.size < 2) return@Canvas
    val stepX = size.width / (dataPoints.size - 1)
    val maxY = dataPoints.maxOf { it.value }.toFloat()

    val path = Path().apply {
        dataPoints.forEachIndexed { i, point ->
            val x = i * stepX
            val y = size.height - (point.value / maxY) * size.height
            if (i == 0) moveTo(x, y) else lineTo(x, y)
        }
    }
    drawPath(
        path = path,
        color = Color(0xFF6200EE),
        style = Stroke(width = 4f, cap = StrokeCap.Round, join = StrokeJoin.Round)
    )
}
```

### Radial Gauge

```kotlin
Canvas(modifier = Modifier.fillMaxSize()) {
    val strokeWidth = 24f
    val radius = (size.minDimension / 2) - strokeWidth
    val startAngle = 135f
    val sweepRange = 270f

    // Background arc
    drawArc(
        color = Color.Gray.copy(alpha = 0.3f),
        startAngle = startAngle,
        sweepAngle = sweepRange,
        useCenter = false,
        style = Stroke(width = strokeWidth, cap = StrokeCap.Round),
        topLeft = Offset(center.x - radius, center.y - radius),
        size = Size(radius * 2, radius * 2)
    )

    // Progress arc
    drawArc(
        color = Color(0xFF6200EE),
        startAngle = startAngle,
        sweepAngle = sweepRange * progress,
        useCenter = false,
        style = Stroke(width = strokeWidth, cap = StrokeCap.Round),
        topLeft = Offset(center.x - radius, center.y - radius),
        size = Size(radius * 2, radius * 2)
    )
}
```

### Scatter Plot

```kotlin
Canvas(modifier = Modifier.fillMaxSize()) {
    for (point in normalised(dataPoints, size)) {
        drawCircle(
            color = point.category.color,
            radius = 8f,
            center = Offset(point.x, point.y)
        )
    }
}
```

---

## Animation with rememberInfiniteTransition

```kotlin
@Composable
fun AnimatedCanvas() {
    val transition = rememberInfiniteTransition(label = "canvas-anim")
    val phase by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2000, easing = LinearEasing)),
        label = "phase"
    )

    Canvas(modifier = Modifier.fillMaxSize()) {
        val offsetY = sin(phase * 2 * PI.toFloat()) * 20f
        translate(top = offsetY) {
            // draw content
        }
    }
}
```

### Particle-Like Effects

```kotlin
@Composable
fun ParticleCanvas(particles: List<Particle>) {
    val transition = rememberInfiniteTransition(label = "particles")
    val time by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(3000, easing = LinearEasing)),
        label = "time"
    )

    Canvas(modifier = Modifier.fillMaxSize()) {
        for (particle in particles) {
            val progress = ((time - particle.birthOffset + 1f) % 1f)
            if (progress > particle.lifetime) continue
            val alpha = 1f - (progress / particle.lifetime)
            val pos = particle.positionAt(progress)
            drawCircle(
                color = particle.color.copy(alpha = alpha),
                radius = 6f,
                center = Offset(pos.x * size.width, pos.y * size.height)
            )
        }
    }
}
```

---

## Performance Guidelines

1. **Avoid allocations inside DrawScope.** Never create `Path`, `Paint`, or `Brush` objects inside the Canvas lambda. Use `remember` to hoist them outside.
2. **Cache TextMeasurer results.** Call `textMeasurer.measure()` outside the draw call; pass the `TextLayoutResult` in.
3. **Use `drawIntoCanvas` for Paint-based operations.** Direct `drawIntoCanvas { canvas -> canvas.nativeCanvas.drawXxx() }` for operations unavailable in DrawScope.
4. **Scope recomposition.** Wrap Canvas in its own composable with only the state it needs — prevents parent recompositions from triggering redraws.
5. **Profile with Android Studio GPU rendering.** Look for frame times exceeding 8ms on the main thread.
6. **Limit Canvas size.** A full-screen Canvas on a large phone is 2400×1080+ pixels. Constrain the frame when only a portion needs custom drawing.

---

## When to Upgrade from Canvas

| Signal | Next Layer |
|---|---|
| Per-pixel effects needed (blur, distortion) | AGSL RuntimeShader (API 33+) or RenderEffect (API 31+) |
| Background / overlay effect on existing composable | Modifier.drawBehind or drawWithContent |
| Existing View-based drawing code | AndroidView wrapping custom View |
| Complex blend modes or layer isolation | `graphicsLayer { compositingStrategy = CompositingStrategy.Offscreen }` |

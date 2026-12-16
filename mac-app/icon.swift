// Draws the Flight Planning app icon (1024 x 1024 PNG). Usage: swift icon.swift out.png
import AppKit

let size: CGFloat = 1024
let s = size / 256
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size), pixelsHigh: Int(size), bitsPerSample: 8,
                           samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
                           bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
let ctx = NSGraphicsContext.current!.cgContext
// Coordinates below are written top-down on a 256 grid, like the web icon.
ctx.translateBy(x: 0, y: size)
ctx.scaleBy(x: s, y: -s)

let black = NSColor(srgbRed: 0.043, green: 0.043, blue: 0.043, alpha: 1).cgColor
let red = NSColor(srgbRed: 0.894, green: 0, blue: 0.169, alpha: 1).cgColor
let white = NSColor.white.cgColor

// Rounded tile with a margin, as macOS icons have
let tile = CGPath(roundedRect: CGRect(x: 12, y: 12, width: 232, height: 232), cornerWidth: 52, cornerHeight: 52, transform: nil)
ctx.addPath(tile); ctx.setFillColor(black); ctx.fillPath()
ctx.saveGState(); ctx.addPath(tile); ctx.clip()
ctx.setFillColor(red); ctx.fill(CGRect(x: 0, y: 12, width: 256, height: 22))
ctx.restoreGState()

func poly(_ pts: [(CGFloat, CGFloat)], _ c: CGColor) {
    ctx.beginPath(); ctx.move(to: CGPoint(x: pts[0].0, y: pts[0].1))
    for p in pts.dropFirst() { ctx.addLine(to: CGPoint(x: p.0, y: p.1)) }
    ctx.closePath(); ctx.setFillColor(c); ctx.fillPath()
}
// Fuselage
ctx.beginPath()
ctx.move(to: CGPoint(x: 40, y: 140)); ctx.addLine(to: CGPoint(x: 196, y: 140))
ctx.addQuadCurve(to: CGPoint(x: 236, y: 152), control: CGPoint(x: 232, y: 140))
ctx.addQuadCurve(to: CGPoint(x: 196, y: 164), control: CGPoint(x: 232, y: 164))
ctx.addLine(to: CGPoint(x: 56, y: 164))
ctx.addQuadCurve(to: CGPoint(x: 40, y: 156), control: CGPoint(x: 44, y: 164))
ctx.closePath(); ctx.setFillColor(white); ctx.fillPath()
poly([(46, 142), (30, 92), (52, 92), (82, 142)], white)        // tail fin
poly([(110, 152), (150, 152), (118, 214), (98, 214)], white)   // near wing
poly([(110, 148), (150, 148), (124, 104), (106, 104)], white)  // far wing
ctx.setFillColor(red); ctx.fill(CGRect(x: 64, y: 146, width: 96, height: 12)) // cargo fill bar
NSGraphicsContext.current?.flushGraphics()
let png = rep.representation(using: .png, properties: [:])!
try! png.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))

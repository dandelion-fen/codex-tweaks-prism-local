using System;
using System.Drawing;
using System.Drawing.Drawing2D;

namespace PrismStandalone {
    public static class PrismBrand {
        public static GraphicsPath Rounded(RectangleF bounds, float radius) {
            var path = new GraphicsPath(); float d = radius * 2;
            path.AddArc(bounds.X, bounds.Y, d, d, 180, 90);
            path.AddArc(bounds.Right-d, bounds.Y, d, d, 270, 90);
            path.AddArc(bounds.Right-d, bounds.Bottom-d, d, d, 0, 90);
            path.AddArc(bounds.X, bounds.Bottom-d, d, d, 90, 90); path.CloseFigure(); return path;
        }
        public static void Draw(Graphics g, RectangleF bounds) {
            var saved=g.Save(); g.TranslateTransform(bounds.X,bounds.Y); g.ScaleTransform(bounds.Width/256F,bounds.Height/256F);
            g.SmoothingMode=SmoothingMode.AntiAlias;
            using(var shape=Rounded(new RectangleF(4,4,248,248),58))
            using(var fill=new LinearGradientBrush(new PointF(20,0),new PointF(228,256),Color.FromArgb(29,34,52),Color.FromArgb(12,15,25)))
            using(var border=new Pen(Color.FromArgb(65,102,116,158),2)) { g.FillPath(fill,shape);g.DrawPath(border,shape); }
            PointF a=new PointF(126,40),b=new PointF(208,88),c=new PointF(177,178),d=new PointF(98,214),e=new PointF(48,164),f=new PointF(77,77),m=new PointF(129,133);
            Fill(g,new[]{a,f,e,m},Color.FromArgb(177,228,255),Color.FromArgb(82,159,230));
            Fill(g,new[]{a,b,m},Color.FromArgb(209,237,255),Color.FromArgb(150,166,255));
            Fill(g,new[]{b,c,d,m},Color.FromArgb(161,143,255),Color.FromArgb(104,79,220));
            Fill(g,new[]{e,d,m},Color.FromArgb(76,144,236),Color.FromArgb(106,91,224));
            using(var line=new Pen(Color.FromArgb(135,233,243,255),1.6F)) {
                g.DrawLines(line,new[]{f,a,b,c,d,e,f});g.DrawLines(line,new[]{a,m,d});g.DrawLine(line,e,m);g.DrawLine(line,m,b);
            }
            g.Restore(saved);
        }
        private static void Fill(Graphics g, PointF[] points, Color top, Color bottom) {
            using(var brush=new LinearGradientBrush(new PointF(64,40),new PointF(192,214),top,bottom))g.FillPolygon(brush,points);
        }
    }
}

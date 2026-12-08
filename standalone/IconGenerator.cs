using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Collections.Generic;
using PrismStandalone;

class IconGenerator {
    static void Main(string[] args) {
        string folder=args[0];Directory.CreateDirectory(folder);
        int[] sizes={16,20,24,32,40,48,64,96,128,256};var images=new List<byte[]>();
        foreach(int size in sizes) {
            using(var bitmap=new Bitmap(size,size,PixelFormat.Format32bppArgb)) {
                using(var graphics=Graphics.FromImage(bitmap)){graphics.Clear(Color.Transparent);PrismBrand.Draw(graphics,new RectangleF(0,0,size,size));}
                using(var bytes=new MemoryStream()){bitmap.Save(bytes,ImageFormat.Png);images.Add(bytes.ToArray());}
                if(size==256)bitmap.Save(Path.Combine(folder,"prism-256.png"),ImageFormat.Png);
            }
        }
        using(var file=File.Create(Path.Combine(folder,"prism.ico")))using(var writer=new BinaryWriter(file)) {
            writer.Write((ushort)0);writer.Write((ushort)1);writer.Write((ushort)sizes.Length);int offset=6+16*sizes.Length;
            for(int i=0;i<sizes.Length;i++){writer.Write((byte)(sizes[i]==256?0:sizes[i]));writer.Write((byte)(sizes[i]==256?0:sizes[i]));writer.Write((byte)0);writer.Write((byte)0);writer.Write((ushort)1);writer.Write((ushort)32);writer.Write(images[i].Length);writer.Write(offset);offset+=images[i].Length;}
            foreach(var bytes in images)writer.Write(bytes);
        }
        Console.WriteLine("Prism vector icon: 10 sizes, 16–256 px.");
    }
}

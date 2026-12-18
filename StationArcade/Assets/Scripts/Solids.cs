using System;
using System.Collections.Generic;

namespace StationArcade
{
    // Indexed meshes shared by all workstations. The front of a print faces local -Z.
    public sealed class Solid
    {
        public readonly List<V> Points=new List<V>(), Normals=new List<V>();
        public readonly List<int> Triangles=new List<int>();
        static readonly Dictionary<int,Solid> library=new Dictionary<int,Solid>();
        public static int ID(Part p){return p.kind==Shape.Ring?100+(int)Math.Round(p.size.y/p.size.x*20000):(int)p.kind;}
        public static Solid For(Part p)
        {
            int key=ID(p);Solid m;
            if(library.TryGetValue(key,out m))return m;
            m=new Solid();library.Add(key,m);
            switch(p.kind){
                case Shape.Block:m.Box();break;
                case Shape.Orb:m.Orb();break;
                case Shape.Disk:m.Disk();break;
                case Shape.Ring:m.Ring(p.size.y/p.size.x);break;
                case Shape.Print:m.Print();break;
            }
            return m;
        }
        public static V Scale(Part p){ return p.kind==Shape.Ring?new V(p.size.x,p.size.x,p.size.x):p.size; }
        static float Cos(float t){return (float)Math.Cos(t*2*Math.PI);}
        static float Sin(float t){return (float)Math.Sin(t*2*Math.PI);}
        static V Cross(V a,V b){return new V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
        static float Dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
        void Add(V p,V n){Points.Add(p);Normals.Add(n);}
        void Tri(int a,int b,int c)
        {
            float sign=Dot(Cross(Points[b]-Points[a],Points[c]-Points[a]),Normals[a]+Normals[b]+Normals[c]);
            Triangles.Add(a);Triangles.Add(sign>0?b:c);Triangles.Add(sign>0?c:b);
        }
        void Quad(int a,int b,int c,int d){Tri(a,b,c);Tri(a,c,d);}
        void Print()
        {
            V n=new V(0,0,-1);
            for(int j=0;j<2;j++)for(int i=0;i<2;i++)Add(new V(i-.5f,j-.5f,0),n);
            Quad(0,1,3,2);
        }
        void Box()
        {
            float[] k={-.5f,-.426f,.426f,.5f};
            V[] axes={new V(1,0,0),new V(0,1,0),new V(0,0,1)};
            for(int i=0;i<3;i++)for(int side=-1;side<=1;side+=2){
                int start=Points.Count;
                V f=axes[i]*side,r=axes[(i+1)%3],u=axes[(i+2)%3];
                for(int y=0;y<4;y++)for(int x=0;x<4;x++){
                    V n=f+r*(x==0?-1:x==3?1:0)+u*(y==0?-1:y==3?1:0);
                    V center=f*.5f+r*k[x]+u*k[y]-n*.074f;
                    n=n*(1f/(float)Math.Sqrt(Dot(n,n)));
                    Add(center+n*.074f,n);
                    int a=start+y*4+x;if(x>0&&y>0)Quad(a-5,a-4,a,a-1);
                }
            }
        }
        void Orb()
        {
            const int slices=16,rows=10;
            for(int j=0;j<=rows;j++)for(int i=0;i<slices;i++){
                float ang=j/(2f*rows)-.25f;
                V n=new V(Cos(ang)*Cos((float)i/slices),Sin(ang),Cos(ang)*Sin((float)i/slices));
                Add(n*.5f,n);
            }
            Grid(slices,rows);
        }
        void Grid(int slices,int rows){
            for(int j=0;j<rows;j++)for(int i=0;i<slices;i++){
                int a=j*slices+i,b=j*slices+(i+1)%slices;
                Quad(a,b,b+slices,a+slices);
            }
        }
        void Disk()
        {
            const int slices=48;
            for(int j=0;j<4;j++)for(int i=0;i<slices;i++){
                float a=(float)i/slices;
                V n=new V(Cos(a),0,Sin(a));
                Add(n*(j==0||j==3?.48f:.5f)+new V(0,j==0?-.5f:j==1?-.42f:j==2?.42f:.5f,0),j==0||j==3?new V(0,j==0?-1:1,0):n);
            }
            Grid(slices,3);
            for(int i=1;i<slices-1;i++){Tri(0,i,i+1);Tri(slices*3,slices*3+i,slices*3+i+1);}
        }
        void Ring(float ratio)
        {
            const int n=88,m=8;
            for(int j=0;j<=m;j++)for(int i=0;i<n;i++){
                float a=(float)i/n,b=(float)j/m;
                V r=new V(Cos(a),0,Sin(a)), normal=r*Cos(b)+new V(0,Sin(b),0);
                Add(r*.5f+normal*(.5f*ratio),normal);
            }
            Grid(n,m);
        }
    }
}

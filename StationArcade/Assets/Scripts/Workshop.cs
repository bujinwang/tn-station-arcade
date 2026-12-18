using System;
using System.Collections.Generic;

namespace StationArcade
{
    public struct V
    {
        public float x,y,z;
        public V(float a,float b,float c){x=a;y=b;z=c;}
        public static V operator+(V a,V b){return new V(a.x+b.x,a.y+b.y,a.z+b.z);}
        public static V operator-(V a,V b){return new V(a.x-b.x,a.y-b.y,a.z-b.z);}
        public static V operator*(V a,float b){return new V(a.x*b,a.y*b,a.z*b);}
    }
    public struct Pose
    {
        public V p,right,up,forward;
        public static Pose Origin {get{return new Pose{right=new V(1,0,0),up=new V(0,1,0),forward=new V(0,0,1)};}}
        public V Point(float x,float y,float z){return p+right*x+up*y+forward*z;}
        public Pose At(float x,float y,float z,float yaw=0,float pitch=0,float roll=0)
        {
            var q=this;q.p=Point(x,y,z);
            if(yaw!=0)Rotate(ref q.forward,ref q.right,yaw);
            if(pitch!=0)Rotate(ref q.up,ref q.forward,pitch);
            if(roll!=0)Rotate(ref q.right,ref q.up,roll);
            return q;
        }
        static void Rotate(ref V a,ref V b,float degrees)
        {
            double t=degrees*Math.PI/180;
            float c=(float)Math.Cos(t),s=(float)Math.Sin(t);
            V v=a*c+b*s;b=b*c-a*s;a=v;
        }
    }
    public enum Shape { Block, Orb, Disk, Ring, Print }
    public struct Part
    {
        public Shape kind; public Pose pose; public V size;
        public int rgb; public float light;
        public string action, art;
    }

    // Coordinates are in metres. Every moving piece uses the same local frame as its controls.
    public sealed class Workshop
    {
        public readonly List<Part> Parts = new List<Part>(640);
        public Pose Eye;
        public const float Fov=39;
        const int Jet=0x0b1429, Dark=0x182843, Metal=0x506589, Silver=0x93abcf, Ice=0xe1eeff;
        const int Blue=0x4176ff, Teal=0x33f4dc, Amber=0xffb229, Lime=0x76ffc1, Pink=0xff6379, Violet=0xb28bff;
        const float X=-2.32f;
        static readonly int[] Colors={0x65d7ff,0x9a92ff,Teal,0x60ccff,0xff8497};
        public static int Accent(int station){return Colors[station];}
        Flow f;
        float t,pan,exit,scan,stamp;
        int color;
        Pose dock;
        static float Sin(float a){return (float)Math.Sin(a);}
        static float Cos(float a){return (float)Math.Cos(a);}
        static float Sat(float v){return Math.Max(0,Math.Min(1,v));}
        static float Ease(float x){x=Sat(x);return x*x*(3-2*x);}
        void Add(Shape k,Pose q,float a,float b,float c,int col,float hot=0,string action=null,string art=null)
        {
            Parts.Add(new Part{kind=k,pose=q,size=new V(a,b,c),rgb=col,light=hot,action=action,art=art});
        }
        void B(Pose q,float x,float y,float z,float w,float h,float d,int col,float l=0,string key=null)
        {Add(Shape.Block,q.At(x,y,z),w,h,d,col,l,key);}
        void Ball(Pose q,float x,float y,float z,float w,float h,float d,int col,float l=0,string key=null)
        {Add(Shape.Orb,q.At(x,y,z),w,h,d,col,l,key);}
        void D(Pose q,float x,float y,float z,float w,float h,int col,float l=0,string key=null)
        {Add(Shape.Disk,q.At(x,y,z),w,h,w,col,l,key);}
        void H(Pose q,float diameter,float thick,int col,float l=1)
        {Add(Shape.Ring,q,diameter,thick,diameter,col,l);}
        void Print(Pose q,float w,float h,string art,string key=null)
        {Add(Shape.Print,q,w,h,.012f,0xffffff,1,key,art);}

        public void Draw(Flow state,float orbit=0,float zoom=0)
        {
            Parts.Clear();f=state;t=f.Clock;color=Accent(f.S);
            bool quiet=f.P.quiet;
            bool send=f.Motion==Effect.Dispatch||f.Motion==Effect.Return;
            float phase=f.Phase;
            scan=!quiet&&(f.Motion==Effect.Read||f.Motion==Effect.Capture)?phase:0;
            stamp=send&&!quiet?Ease(phase*5)*(1-Ease((phase-.29f)*5)):0;
            exit=quiet||!send?0:Ease((phase-.43f)/.57f);
            pan=quiet?0:f.Direction*(1-Ease(f.Travel));
            float nod=quiet?0:Sin(t*.54f)*.038f;
            float travel=zoom+scan*.33f;
            // Orbit around the machine, retaining the offset for the status panel.
            Pose pivot=Pose.Origin.At(X,0,0,orbit);
            Eye=pivot.At(-X+.92f*pan,4.38f+nod+.28f*pan,-12+travel,-pan*2.4f,12.45f+nod*1.4f);
            dock=Pose.Origin.At(X,0,0);
            Room();
            Platform();
            Bot();
            if(f.R==null)return;
            if(f.Screen==Mode.Done){Medallion();return;}
            bool tasks=f.Screen==Mode.Task||f.Screen==Mode.Problem;
            float entry=quiet?0:1-Ease(f.Arrival*1.46f);
            float offset=-f.Direction*entry*7+(f.Motion==Effect.Return?-1:1)*exit*10;
            Pose unit=dock.At(offset,0,0);
            if(f.M<2){
                if(!tasks||send){
                    Crate(unit,quiet?1:Ease((f.Arrival-.29f)*1.6f)*(1-Ease(phase*3)* (send?1:0)),send);
                }else if(f.Review){Pages(unit);}
                else if(f.S==2){Scanner(unit);}
                else{Prep(unit);}
                if(scan>0)Beam(unit);
            }
            else Terminal(unit);
            if(stamp>0)Press(unit);
            if(exit>0)for(int i=0;i<32;i++){
                float k=(exit+i*.113f)%1;
                Ball(dock,(f.Motion==Effect.Return?-1:1)*k*7,1.25f+Sin(i*1.81f)*(.2f+exit),Cos(i*.83f),.11f,.048f,.047f,color,1.4f);
            }
        }
        void Room()
        {
            var wall=Pose.Origin.At(X,0,0);
            B(wall,0,3.4f,13,57,24,.24f,0x0e1938,.65f);
            B(wall,0,-.75f,2,45,.46f,28,0x152440);
            for(int i=-6;i<=6;i++)B(wall,i*2,-.51f,0,.018f,.018f,24,0x365077,.6f);
            for(int i=0;i<10;i++)B(wall,0,-.505f,-7+i*2,29,.018f,.023f,0x385479,.6f);
            // City lights and a planet beyond the observation window.
            Ball(wall,-2.15f,4.03f,11,6.7f,6.7f,6.7f,0x3367ac,.12f);
            H(wall.At(-2.15f,4.03f,10.92f,0,88,-21),6.8f,.036f,0x6bafff,1);
            for(int i=0;i<82;i++){
                float b=.017f+(i%5)*.007f;
                Ball(wall,Sin(i*13.673f)*11,2.7f+Cos(i*7.825f)*5,9.1f,b,b,b,0xa1caff,.92f);
            }
            for(int i=0;i<27;i++){
                float x=(i-13)*.68f,h=1.28f+1.1f*Sin(i*1.62f)+.42f*Cos(i*8.3f);
                B(wall,x,h*.5f,7.8f,.67f,h+1,.62f,0x182a50,.25f);
                if(i%3!=1)for(int k=0;k<3;k++)B(wall,x,h+.27f-.22f*k,7.48f,.32f,.047f,.035f,i%3==2?0x5c7cab:0x65a5c4,.68f);
            }
            var gate=wall.At(0,2.34f,4.24f,0,90);
            H(gate,8.42f,.39f,Dark,.08f);H(gate.At(0,-.135f,0),8.29f,.18f,Metal,.16f);
            H(gate.At(0,-.176f,0),8.11f,.034f,color,1.32f);H(gate,7.88f,.022f,0x579fdd,.88f);
            for(int j=0;j<52;j++){
                var m=wall.At(0,2.34f,4f,0,0,j*360/52f);
                B(m,0,4.26f,0,.18f,.084f,.09f,j%5==0?color:Silver,j%5==0?1f:.15f);
            }
            foreach(int side in new[]{-1,1}){
                B(wall,side*7.2f,3.58f,4.38f,6.25f,9,1.22f,0x152340);
                for(int j=0;j<5;j++){
                    float ax=side*(4.6f+j*1.4f);
                    B(wall,ax,3,3.41f,1.29f,8,1.02f,j%2==0?Dark:Jet);
                    B(wall,ax-.44f*side,3.64f,2.87f,.054f,4.76f,.08f,j==0?color:0x557db0,1);
                    for(int k=0;k<6;k++)B(wall,ax,2.47f+.16f*k,2.876f,.57f,.054f,.1f,j%2==0?Metal:Blue,.32f);
                }
                B(wall,side*3.94f,2.8f,4.04f,.26f,7,.4f,Metal);
                B(wall,side*3.94f,2.8f,3.79f,.085f,5.21f,.087f,0x7abbee,1);
            }
            B(wall,0,6.59f,3.9f,26,1,1.7f,Jet);B(wall,0,6.09f,3.3f,16,.11f,.11f,Ice,1);
        }
        void Platform()
        {
            // Powered rollers continue on both sides of a rotatable inspection table.
            B(dock,0,-.21f,0,31,.46f,2.56f,Jet);
            for(int side=-1;side<=1;side+=2){
                B(dock,0,.16f,1.25f*side,31,.34f,.17f,Metal);
                B(dock,0,.18f,1.35f*side,31,.063f,.055f,0x55aeff,1.2f);
            }
            for(int j=-25;j<26;j++){
                float x=j*.4f+(t*.45f%1)*.4f;
                if(Math.Abs(x)>2)D(dock.At(x,.165f,0,0,90),0,0,0,.34f,2.4f,j%5==0?Silver:Metal);
            }
            D(dock,0,-.11f,0,5.35f,.82f,Jet);
            D(dock,0,.18f,0,5.28f,.16f,Metal);
            D(dock,0,.31f,0,4.99f,.2f,Dark);
            D(dock,0,.427f,0,4.43f,.054f,0x223454);
            H(dock.At(0,.286f,0),5.10f,.054f,color,1.55f);
            H(dock.At(0,.406f,0),4.63f,.046f,Teal,1.2f);
            H(dock.At(0,.456f,0),4.18f,.019f,Silver,.68f);
            for(int i=0;i<48;i++){
                var r=dock.At(0,.414f,0,7.5f*i+t*4);
                B(r,0,0,-2.404f,.14f,.032f,.115f,i%6<2?color:Metal,i%6<2?1.09f:0);
            }
            for(int i=0;i<13;i++){
                var r=dock.At(0,.026f,0,(i-6)*6.6f);
                B(r,0,0,-2.67f,.188f,.068f,.03f,i<4*Flow.Bits(f.R==null?0:f.R.checks)?Teal:Metal,.72f);
            }
        }
        void Bot()
        {
            var pet=dock.At(3.04f+Sin(t*.82f)*.11f,3.5f+.13f*Sin(t*2.25f),.4f,25+6*Sin(t),-6,5*Cos(t));
            B(pet,0,0,0,1.05f,.75f,.67f,Ice);
            B(pet,0,0,-.292f,.952f,.57f,.23f,Jet);
            for(int s=-1;s<=1;s+=2){
                Ball(pet,.17f*s,.028f,-.414f,.082f,Sin(t*1.8f)>.985f?.034f:.209f,.05f,f.Warning>0?Pink:Teal,1.6f);
                D(pet.At(.54f*s,.01f,0,0,0,90),0,0,0,.29f,.18f,Blue);
                Ball(pet,.43f*s,-.637f+.09f*Cos(t*3+s),0,.201f,.36f,.26f,Ice);
            }
            B(pet,0,-.564f,0,.62f,.469f,.471f,Ice);
            B(pet,0,-.565f,-.25f,.3f,.09f,.04f,color,1.3f);
            D(pet,0,-.83f,0,.381f,.1f,Dark);
            Ball(pet,0,-.928f,0,.239f,.165f,.27f,color,1.48f);
            B(pet,0,.45f,0,.04f,.22f,.05f,Silver);Ball(pet,0,.59f,0,.155f,.155f,.155f,Amber,1.29f);
            H(dock.At(3.04f,.39f,.4f),.77f,.017f,color,.71f);
        }
        void Crate(Pose p,float lift,bool send)
        {
            string open=f.M<2?"scan":"open";
            var b=p.At(0,0,0,-9);
            D(p,0,.461f,0,3.89f,.017f,Jet);
            B(b,0,1.09f,0,3.03f,1.17f,1.87f,Dark,0,open);
            B(b,0,.58f,0,3.21f,.23f,1.95f,Silver);
            B(b,0,1.31f,-.93f,2.63f,.738f,.102f,Ice,0,open);
            B(b,0,1.05f,-.988f,1.48f,.4f,.067f,Jet);
            B(b,0,1.076f,-1.028f,.96f,.062f,.026f,Teal,1.5f);
            B(b,0,1.68f,0,3.19f,.142f,2,Silver);
            B(b,0,1.759f,0,2.87f,.03f,1.68f,Jet);
            for(int i=-1;i<=1;i+=2){
                B(b,i*1.47f,1.1f,0,.32f,1.24f,2.03f,0x596e98);
                B(b,i*1.49f,1.09f,-1.01f,.283f,.98f,.06f,Jet);
                B(b,i*1.49f,1.21f,-1.046f,.1f,.54f,.031f,Amber,1);
                B(b,i*1.65f,1.14f,0,.077f,.66f,1.27f,Ice);
                for(int j=0;j<5;j++)B(b,i*1.692f,1.142f,(j-2)*.173f,.04f,.38f,.067f,Metal);
            }
            var lid=b.At(0,1.77f,.904f,0,lift*104);
            B(lid,0,.09f,-.915f,3.24f,.244f,2.04f,Ice,0,open);
            B(lid,0,-.03f,-.915f,2.79f,.136f,1.557f,Metal);
            B(lid,0,-.113f,-.915f,2.403f,.055f,1.204f,Dark);
            for(int i=0;i<9;i++)B(b,-.65f+i*.12f,1.476f,-.996f,.062f,.17f,.064f,i<5?Blue:Silver);
            if(f.M<2)Print(b.At(1.039f,1.308f,-1.057f),.526f,.526f,"tag","scan");
            if(lift<.25f||send)return;
            if(f.M>=2){Terminal(p.At(0,1.56f,0));return;}
            if(f.Current.Count>1)for(int k=-1;k<=1;k++){
                if(k==0)continue;
                var side=p.At(k*1.63f*lift,1.24f+1.37f*lift+.06f*Sin(t*2+k),.031f,-k*28,-7,-k*17);
                if(f.Film)Spool(side,.68f,"job:"+k);
                else Folder(side,.704f,k<0?0x468aff:0x856aff,"job:"+k);
            }
            var center=p.At(0,1.14f+1.93f*lift+Sin(t*2.1f)*.063f,-.589f,-9+Sin(t)*6,-10,Math.Min(3,3*Sin(t*.8f)));
            if(f.Film)Spool(center,1.06f,open);
            else Folder(center,1.06f,Amber,open);
        }
        void Folder(Pose p,float s,int hue,string action)
        {
            B(p,0,0,.156f*s,2.19f*s,1.48f*s,.135f*s,hue,0,action);
            B(p,-.58f*s,.733f*s,.147f*s,.966f*s,.301f*s,.135f*s,hue,0,action);
            for(int j=0;j<3;j++){
                var sheet=p.At(0,.222f*s,s*(.038f-.123f*j),0,0,(1-j)*6);
                B(sheet,0,0,0,1.875f*s,(1.73f-.101f*j)*s,.085f*s,j==1?0xb2d7ff:Ice,0,action);
                B(sheet,-.24f*s,.58f*s,-.049f*s,1.081f*s,.052f*s,.02f*s,0x6397cd);
                B(sheet,0,.44f*s,-.049f*s,1.586f*s,.04f*s,.02f*s,0x8caddf);
            }
            var cover=p.At(0,-.126f*s,-.335f*s,0,-9);
            B(cover,0,0,0,2.279f*s,1.32f*s,.209f*s,hue,hue==Amber?.73f:.31f,action);
            B(cover,0,.561f*s,-.102f*s,2.155f*s,.053f*s,.025f*s,hue==Amber?0xffe7a0:Ice,.42f);
            B(cover,-.493f*s,.156f*s,-.102f*s,.787f*s,.243f*s,.059f*s,Ice);
            for(int k=-1;k<=1;k++)B(cover.At((.691f+.126f*k)*s,-.33f*s,-.112f*s,0,0,-22),0,0,0,.062f*s,.283f*s,.048f*s,hue==Amber?0xbd6111:Dark);
        }
        void Spool(Pose p,float s,string action)
        {
            var face=p.At(0,0,0,0,90);
            D(face,0,0,0,s*1.78f,.35f,Jet);
            for(int a=-1;a<=1;a+=2)D(face,0,.19f*a,0,s*1.96f,.102f,Silver,0,action);
            H(face.At(0,-.246f,0),1.86f*s,.043f,Teal);
            for(int i=0;i<6;i++){
                float turn=i*1.0472f+t*.265f;
                D(face,.609f*s*Cos(turn),-.244f,.609f*s*Sin(turn),s*.436f,.019f,Jet);
            }
            D(face,0,-.266f,0,s*.459f,.08f,Blue);D(face,0,-.311f,0,.241f*s,.063f,Jet);
        }
        void Pages(Pose unit)
        {
            int page=f.Page;
            float flip=1-Ease(f.Flip);
            for(int j=0;j<3;j++){
                if(j==page)continue;
                int side=(j+3-page)%3==1?1:-1;
                Pose leaf=unit.At(side*1.978f,2.21f,.37f,-32*side,-6,-12*side);
                B(leaf,0,0,0,1.7f,2.39f,.112f,f.IsChecked(j)?Teal:Metal,.47f,"page:"+j);
                Print(leaf.At(0,0,-.063f),1.57f,2.25f,"sheet"+f.Sheet(j),"page:"+j);
            }
            var main=unit.At(flip*1.5f,2.51f+.043f*Sin(t*2),-.495f,-7+flip*69,-9,((f.R.upsideDown&(1<<page))!=0?180:0)+flip*14);
            B(main,0,0,0,2.422f,3.228f,.147f,f.IsChecked(page)?Teal:color,.54f,"rotate");
            Print(main.At(0,0,-.081f),2.305f,3.11f,"sheet"+f.Sheet(page),"rotate");
            B(main,0,1.594f,-.101f,1.075f,.099f,.1f,Metal);
            for(int i=0;i<3;i++)D(unit,(i-1)*.475f,.483f,-1.336f,.342f,.067f,f.IsChecked(i)?Teal:Metal,f.IsChecked(i)?1.3f:.12f,"page:"+i);
        }
        void Prep(Pose unit)
        {
            if(f.Film)Spool(unit.At(0,2.25f,0,-12,-11),1.56f,f.S==0&&!f.R.covered?"cover":"check:0");
            else if(f.S==0){
                var sheet=unit.At(0,2.27f,0,-12,-10);
                B(sheet,0,0,0,2.51f,3.13f,.124f,Ice,0,"cover");
                Print(sheet.At(0,.073f,-.069f),1.858f,1.858f,"tag","cover");
                B(sheet,0,-1.153f,-.089f,1.715f,.082f,.03f,f.R.covered?Teal:Blue,.67f);
            }else for(int i=0;i<3;i++)
                Folder(unit.At((i-1)*1.401f,1.692f+(f.IsChecked(i)?.692f:0),.278f*Math.Abs(1-i),-16,-11,(1-i)*8),.858f,f.IsChecked(i)?Teal:Amber,"check:"+i);
        }
        void Scanner(Pose p)
        {
            var a=p.At(0,0,0,-11);
            B(a,0,1.21f,0,3.58f,1.325f,2.44f,Metal,0,"capture");
            B(a,0,1.36f,-1.224f,3,.48f,.133f,Jet);
            B(a,0,1.79f,0,3.597f,.401f,2.61f,Ice,0,"capture");
            B(a,0,2.012f,.45f,2.97f,.04f,.95f,Jet);
            B(a,0,.844f,-1.255f,2.281f,.127f,.193f,Teal,1.2f);
            float k=(scan*3)%1;
            if(f.Film){for(int j=-1;j<=1;j+=2)Spool(a.At(j*.849f,2.82f,.302f,0,-7,scan*720),.793f,"capture");}
            else{
                var input=a.At(0,3.08f-2.15f*k,.57f,0,16);
                if(k<.93f){B(input,0,0,0,1.97f,2.31f,.088f,Ice);Print(input.At(0,0,-.052f),1.91f,2.276f,"sheet"+f.Sheet(Math.Min(2,(int)(scan*3))));}
                B(a,0,1.32f,-1.36f-k*.45f,1.94f,.042f,.47f+k*.91f,Ice);
            }
            Ball(a,1.344f,1.804f,-1.354f,.184f,.18f,.07f,Teal,1.25f,"capture");
        }
        void Terminal(Pose p)
        {
            var q=p.At(0,1.51f,0,-13,-6);
            string action=f.Screen==Mode.Select?"open":null;
            if(f.M==Flow.BodyCam){
                B(q,0,0,0,1.719f,2.12f,.744f,Dark,0,action);
                var lens=q.At(0,.233f,-.488f,0,90);
                D(lens,0,0,0,1.393f,.351f,Silver);D(lens,0,-.2f,0,1.16f,.167f,Jet,0,action);
                H(lens.At(0,-.29f,0),.937f,.034f,Teal);Ball(q,0,.226f,-.762f,.677f,.677f,.23f,Blue);
                B(q,0,-.74f,-.394f,.676f,.087f,.056f,Pink,1.4f);return;
            }
            B(q,0,.31f,0,3.08f,1.98f,.29f,Silver,0,action);
            B(q,0,.31f,-.162f,2.887f,1.766f,.088f,Jet,0,action);
            for(int j=0;j<6;j++){
                float v=.701f+.62f*(1+Sin(j*4.3f+t));
                B(q,-1.147f,.89f-j*.235f,-.227f,.12f,.1f,.04f,Teal,1);
                B(q,-.896f+v*.5f,.89f-j*.235f,-.227f,v,.066f,.04f,j%2==0?Blue:Silver,.8f);
            }
            B(q,0,-.821f,-.432f,3.244f,.19f,1.475f,Metal);
            for(int i=0;i<24;i++)B(q,(i%8-3.5f)*.34f,-.691f,-.274f-i/8*.303f,.28f,.102f,.259f,i%8==f.Focus?Teal:Ice,.3f);
        }
        void Beam(Pose p)
        {
            float y=.8f+3.16f*(.5f-.5f*Cos(scan*6.2832f));
            B(p,0,y,-1.65f,4.57f,.032f,.055f,Teal,1.86f);
            for(int i=-1;i<=1;i+=2){
                B(p,i*2.297f,y,-.034f,.096f,.118f,3.288f,Dark);
                B(p,i*2.297f,y,-1.69f,.178f,.191f,.14f,Teal,1.38f);
            }
            for(int i=0;i<42;i++)Ball(p,2.132f*Sin(i*8.11f),y+.315f*Cos(t*7+i),-1.613f+.26f*Sin(t*3+i),.038f,.046f,.027f,Teal,1.51f);
        }
        void Press(Pose p)
        {
            var press=p.At(0,7.47f-stamp*5.324f,0);
            D(press,0,1.81f,0,.561f,3.3f,Silver);D(press,0,.49f,0,1.14f,.72f,Dark);
            D(press,0,.18f,0,1.86f,.284f,f.Returned?Pink:Teal,.69f);
            D(press,0,.045f,0,1.79f,.132f,Jet);
        }
        void Medallion()
        {
            var token=dock.At(0,2.43f+.11f*Sin(t*2.1f),0,-13+Sin(t)*13,-12);
            int c=f.Returned?Pink:Amber;
            var face=token.At(0,0,0,0,90);
            D(face,0,0,0,2.92f,.392f,c);D(face,0,-.214f,0,2.538f,.11f,Dark);
            H(face.At(0,-.293f,0),2.36f,.06f,c);
            B(token.At(-.463f,-.119f,-.286f,0,0,-42),0,0,0,.873f,.241f,.17f,c,.77f);
            B(token.At(.28f,.129f,-.286f,0,0,47),0,0,0,1.532f,.241f,.17f,c,.77f);
            if(!f.P.quiet)for(int i=0;i<28;i++){
                var r=dock.At(0,1.036f+(i*.149f+t*1.08f)%3.6f,0,i*99+t*22,0,t*28);
                B(r,0,0,1.724f+Sin(i)*.5f,.087f,.113f,.048f,i%2==0?color:c,1.19f);
            }
        }
    }
}

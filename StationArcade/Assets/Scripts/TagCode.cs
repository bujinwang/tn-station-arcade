using System;
using System.Text;

namespace StationArcade
{
    // ISO QR v2-L, byte mode, one RS block, fixed valid mask 0. All sample IDs use ASCII.
    public static class TagCode
    {
        const int N=25;
        static int Multiply(int a,int b)
        {
            int value=0;
            for(;b>0;b>>=1){if((b&1)!=0)value^=a;a<<=1;if(a>=256)a^=0x11d;}
            return value;
        }
        static byte[] Words(string code)
        {
            var src=Encoding.ASCII.GetBytes(code);
            if(src.Length>32)throw new ArgumentException("Tag exceeds version 2");
            byte[] data=new byte[44];data[0]=(byte)(0x40|src.Length>>4);data[1]=(byte)(src.Length<<4);
            for(int i=0;i<src.Length;i++){data[i+1]|=(byte)(src[i]>>4);data[i+2]=(byte)(src[i]<<4);}
            for(int i=src.Length+2;i<34;i++)data[i]=(byte)(((i-src.Length)%2==0)?236:17);
            var generator=new int[11];generator[0]=1;int root=1;
            for(int i=0;i<10;i++){
                for(int j=i+1;j>0;j--)generator[j]^=Multiply(generator[j-1],root);
                root=Multiply(root,2);
            }
            var temp=(byte[])data.Clone();
            for(int i=0;i<34;i++){
                int v=temp[i];
                for(int j=0;j<11;j++)temp[i+j]^=(byte)Multiply(generator[j],v);
            }
            Array.Copy(temp,34,data,34,10);
            return data;
        }
        public static bool[,] Make(string code)
        {
            var bits=Words(code);var filled=new bool[N,N];var map=new bool[N,N];
            Action<int,int,bool> set=(x,y,v)=>{if(x>=0&&y>=0&&x<N&&y<N){map[x,y]=v;filled[x,y]=true;}};
            for(int i=0;i<N;i++){set(i,6,(i&1)==0);set(6,i,(i&1)==0);}
            for(int n=0;n<3;n++)for(int a=-4;a<=4;a++)for(int b=-4;b<=4;b++){
                int r=Math.Max(Math.Abs(a),Math.Abs(b));
                set((n==1?21:3)+a,(n==2?21:3)+b,r!=4&&r!=2);
            }
            for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)set(18+i,18+j,Math.Max(Math.Abs(i),Math.Abs(j))!=1);
            for(int i=0;i<15;i++){
                bool dark=((0x77c4>>i)&1)==1;
                if(i<8){set(8,i<6?i:i+1,dark);set(24-i,8,dark);}
                else {set(i==8?7:14-i,8,dark);set(8,i+10,dark);}
            }
            set(8,17,true);
            bool up=true;int k=0;
            for(int col=N-1;col>0;col-=2){
                if(col==6)col=5;
                for(int i=0;i<N;i++)for(int b=0;b<2;b++){
                    int x=col-b,y=up?24-i:i;
                    if(filled[x,y])continue;
                    map[x,y]=(k<352&&((bits[k/8]>>(7-k%8))&1)==1)^((x+y)%2==0);
                    k++;
                }
                up=!up;
            }
            return map;
        }
    }
}

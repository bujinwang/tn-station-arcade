using System;
namespace StationArcade
{
    public static class SoundBank
    {
        public const int Rate=44100;
        static readonly int[][] Notes={
            new[]{860},new[]{392,587},new[]{196,392,494},new[]{410,820,1230},
            new[]{784,1046},new[]{330,220},new[]{89,66},new[]{523,659,784,1046},
            new[]{523,659,784,1046,1318,1568},new[]{659,493,392},new[]{880,1175}
        };
        static float[] HoverTone()
        {
            // A quiet, rising 80 ms pulse distinct from the mechanical click.
            var output=new float[Rate*80/1000];
            double phase=0;
            for(int i=0;i<output.Length;i++){
                double t=(double)i/Rate;
                double frequency=740+370*Math.Min(1,t/.055);
                double envelope=t<.005?t/.005:Math.Exp(-95*(t-.005));
                output[i]=(float)(.085*envelope*Math.Sin(phase));
                phase+=2*Math.PI*frequency/Rate;
            }
            return output;
        }
        public static float[] Samples(Cue cue)
        {
            if(cue==Cue.Hover)return HoverTone();
            var notes=Notes[(int)cue];
            bool impact=cue==Cue.Stamp,laser=cue==Cue.Laser,mechanical=cue==Cue.Rail;
            double spacing=impact?.065:laser?.11:.081;
            double length=cue==Cue.Click?.082:mechanical?.38:.264;
            var samples=new float[(int)((length+notes.Length*spacing)*Rate)];
            var noise=new Random(628);
            for(int j=0;j<notes.Length;j++){
                int start=(int)(j*spacing*Rate);
                for(int i=0;i<(int)(length*Rate);i++){
                    double t=(double)i/Rate;
                    double phase=Math.PI*2*notes[j]*t*(laser?.67+1.85*t:impact?1.43-1.5*t:1);
                    double tone=Math.Sin(phase)+.142*Math.Sin(phase*2.01);
                    if(mechanical||impact||cue==Cue.Page)tone+=(noise.NextDouble()*2-1)*(impact?1.4:.39)*Math.Exp(-t*45);
                    double env=Math.Min(1,t*500)*Math.Exp(-t*6/length);
                    samples[start+i]+=(float)(.245*env*tone);
                }
            }
            return samples;
        }
    }
}

using System;
using System.Collections.Generic;

namespace StationArcade
{
    [Serializable]
    public class Ticket
    {
        public int module, id, stage, customer, order, earned, checks, upsideDown, format;
        public bool covered, captured;
        public string issue = "";
        public string Name { get { return new[] {"Folder", "Reel", "Exam", "Case"}[module]+" "+id; } }
        public string Code { get { return "DEMO_B"+id+"_F01_"+(module==1?"FILM":"DOC"); } }
        public string Box { get { return "B"+id; } }
        public string Site { get { return id%2==0 ? "West office":"North office"; } }
        public int[] Values { get { return new[] {id,(id+7)%10,8,id%7+2}; } }
    }

    [Serializable]
    public class Profile
    {
        public List<Ticket> jobs = new List<Ticket>();
        public List<string> history = new List<string>();
        public int module=0, station=3, xp=620, serial=200, selected=120, volume=55;
        public bool quiet, mute, participant;
        public Ticket Add(int m,int s,int id,int customer=0,int order=0)
        {
            var r = new Ticket { module=m, stage=s, id=id, customer=customer, order=order==0?480+id%2:order };
            jobs.Add(r);
            return r;
        }
        // Only called when reading a five-workspace save under the old key.
        // The old save remains intact. Preserve earned XP and user preferences.
        public void ImportLegacyWorkspaces()
        {
            jobs.RemoveAll(t=>t.module==2);
            foreach(var t in jobs)if(t.module>2)t.module--;
            history.RemoveAll(line=>line!=null&&line.StartsWith("QA ",StringComparison.OrdinalIgnoreCase));
            if(module==2){module=0;station=3;selected=120;}
            else if(module>2)module--;
        }
        public static Profile Demo()
        {
            var d=new Profile();
            for(int m=0;m<Flow.Modules.Length;m++)
                for(int s=0;s<Flow.Steps[m].Length;s++)
                    for(int k=0;k<(m<2?3:2);k++){
                        var r=d.Add(m,s,100+10*s+k);
                        if(m==0 && r.id==120) {r.stage=3;r.checks=1;}
                    }
            for(int m=0;m<2;m++) for(int id=143;id<145;id++) d.Add(m,4,id,1,340+id);
            return d;
        }
    }

    public enum Mode { Select, Task, Problem, Done, Menu, Settings, Log, Intake, Reset }
    public enum Effect { None, Read, Capture, Dispatch, Return }
    public enum Cue { Click, Select, Rail, Laser, Check, Fail, Stamp, Success, Level, Page, Return, Hover }
    // The state machine is independent of frame rate and contains only synthetic work.
    public sealed class Flow
    {
        public const int DataEntry=2, BodyCam=3;
        public static readonly string[] Modules={"Document digitization","Film digitization","Data entry","Body cam"};
        public static readonly string[][] Steps={
            new[]{"Cover","Preparation","Scanning","Verification","Quality control"},
            new[]{"Receiving","Preparation","Scanning","Processing","Quality control"},
            new[]{"Upload","Enter marks"},new[]{"Import","Cases","Statistics"}};
        public static readonly string[] Customers={"EPS training","Finch & Quill Law"};
        public static readonly string[] Problems={"Missing page or frame","Image out of focus","Incorrect sequence","Damaged original","Incorrect cover"};
        public static readonly string[] Formats={"Rapid scanner","Large format","Microfilm","Microfiche"};
        public int Sheet(int n){return n+(R!=null&&R.customer==1?3:0);}
        public static readonly string[] Services={"In person","Courier","Internal transfer"};
        public static readonly string[] Offices={"Choose location","North office","West office"};
        public Profile P;
        public readonly Redaction Cases=new Redaction();
        public Ticket R;
        public Action<Cue> Sound;
        public Mode Screen;
        public Effect Motion;
        public float Clock, Arrival, Flip, Phase, Highlight, Warning, Travel, Direction=1;
        public string Message="", Code="";
        public string[] Marks={"","","",""};
        public int Focus=-1, Page, Match, Reason, Target, Award, LastStage, IntakeClient, IntakeOrder, Delivery, LogOffset;
        public bool Returned, NewLevel, Dirty;
        public int M {get{return P.module;}}
        public int S {get{return P.station;}}
        public int Limit {get{return Steps[M].Length-(M<2&&P.participant?1:0);}}
        public string Title {get{return Steps[M][S];}}
        public bool Film {get{return M==1;}}
        public bool Review {get{return M<2&&S>=3;}}
        public bool Filter {get{return M<2&&(S==0||S==4);}}
        public bool Busy {get{return Motion!=Effect.None;}}
        public bool CanType {get{return !Cases.Active&&!Busy&&((Screen==Mode.Select&&M<2&&R!=null)||(Screen==Mode.Task&&M==DataEntry&&S==1));}}
        public string Format {get{return Formats[(Film?2:0)+R.format];}}
        public string PageName {get{return Film?"Frame":"Page";}}
        public string MatchText {get{return S==0?Offices[Match]:Match==0?"Choose case":"C-"+(R.id+2-Match);}}
        public bool CanNext {get{return Screen==Mode.Done&&R!=null&&R.stage<Limit;}}
        public string[] Checklist {
            get {
                if(M<2 && S==0 && R.covered)return new[]{"Printed code matches the box",Film?"Cover placed before the reel":"Cover placed before page one"};
                if(M<2 && S==1)return Film?new[]{"Reel ID matches the cover","No damage on film","Leader ready to load"}:
                    new[]{"Clips and staples removed","Pages unfolded and in order","Cover sheet on top"};
                if(M==DataEntry && S==0)return new[]{"File name and version match","Three marks columns present"};
                if(M==BodyCam && S==2)return new[]{"One record linked to one ID"};
                return null;
            }
        }
        public Flow(Profile data=null)
        {
            P=data??Profile.Demo();
            if(P.module<0||P.module>=Modules.Length)P.module=0;
            Go(M,Math.Max(0,Math.Min(S,Limit-1)),P.selected);
        }

        public List<Ticket> Queue(int station,bool customer=false,bool order=false)
        {
            var list=new List<Ticket>();
            foreach(Ticket t in P.jobs)
                if(t.module==M && t.stage==station && (R==null ||
                    ((!customer||t.customer==R.customer)&&(!order||t.order==R.order))))list.Add(t);
            return list;
        }
        public List<Ticket> Current {get{return Queue(S,S==4&&M<2,Filter);}}
        public int Waiting {get{return Queue(S,S==4&&M<2).Count;}}
        public static int Wrap(int v,int n){return (v%n+n)%n;}
        public static int Bits(int bits){int count=0;while(bits>0){count+=bits&1;bits>>=1;}return count;}
        public bool IsChecked(int n){return (R.checks&(1<<n))!=0;}
        public void StartAudio(Action<Cue> output)
        {
            Sound=output;
            Play(Cue.Rail);
        }
        public void Play(Cue cue){if(!P.mute&&P.volume>0&&Sound!=null)Sound(cue);}
        string hoveredAction;
        int hoveredRegion;
        float hoverAfter;
        public void Hover(string action,int region,float now)
        {
            if(action==hoveredAction && region==hoveredRegion)return;
            hoveredAction=action;hoveredRegion=region;
            if(action==null||Busy||P.mute||P.volume<=0||now<hoverAfter)return;
            hoverAfter=now+.085f;
            Play(Cue.Hover);
        }
        public void SuppressHover(float now)
        {
            hoveredAction=null;hoveredRegion=0;hoverAfter=now+.11f;
        }
        void Error(string msg){Message=msg;Warning=3.8f;Play(Cue.Fail);}
        void Clear(){Message="";Warning=0;Focus=-1;}
        void Pick(Ticket job)
        {
            R=job;P.selected=R==null?-1:R.id;
            Clear();Motion=Effect.None;Screen=Mode.Select;Phase=0;Code="";Page=0;Match=0;
            for(int i=0;i<Marks.Length;i++)Marks[i]="";
            Arrival=P.quiet?1:0;
            Flip=1;Dirty=true;
        }
        public void Go(int m,int s,int id=-1)
        {
            if(m<0||m>=Modules.Length||s<0||s>=Steps[m].Length-(m<2&&P.participant?1:0))return;
            Direction=s<S?-1:1;P.module=m;P.station=s;
            var list=Queue(s);
            Pick(list.Find(t=>t.id==id)??(list.Count>0?list[0]:null));
            Travel=P.quiet?1:0; Play(Cue.Rail);
        }
        public List<Ticket> Choices(string kind)
        {
            if(kind=="job")return Current;
            var result=new List<Ticket>();
            foreach(Ticket t in Queue(S,kind=="order"&&S==4)){
                if(!result.Exists(other=>kind=="customer"?other.customer==t.customer:other.order==t.order))result.Add(t);
            }
            return result;
        }
        public int Position(string kind,List<Ticket> list)
        {
            return list.FindIndex(t=>kind=="customer"?t.customer==R.customer:kind=="order"?t.order==R.order:t.id==R.id);
        }
        void Cycle(string kind,int direction)
        {
            var list=Choices(kind); if(list.Count<2)return;
            Direction=direction;
            Pick(list[Wrap(Position(kind,list)+direction,list.Count)]);
            Play(Cue.Select);
        }
        void Start(Effect effect,Cue cue)
        {
            Clear();
            Motion=effect; Phase=0;Play(cue);
        }
        void Open()
        {
            Clear(); Screen=Mode.Task; Page=0;
            if(Review)while(Page<2&&IsChecked(Page))Page++;
            Flip=P.quiet?1:0;Highlight=1;
            Play(Cue.Check);
        }
        public void Tick(float delta)
        {
            if(Cases.Active){Cases.Tick(delta);return;}
            if(!P.quiet)Clock+=delta;
            Arrival=P.quiet?1:Math.Min(1,Arrival+delta*1.2f);
            Travel=P.quiet?1:Math.Min(1,Travel+delta*1.55f);
            Flip=P.quiet?1:Math.Min(1,Flip+delta*3.4f);
            Highlight=Math.Max(0,Highlight-delta*1.8f);
            Warning=Math.Max(0,Warning-delta);
            if(!Busy)return;
            var motion=Motion;
            float duration=motion==Effect.Read?.88f:motion==Effect.Capture?1.9f:1.36f;
            Phase=Math.Min(1,Phase+delta/(P.quiet?.075f:duration));
            if(Phase<1)return;
            Motion=Effect.None;
            if(motion==Effect.Read)Open();
            else if(motion==Effect.Capture){R.captured=true;Dirty=true;Play(Cue.Check);}
            else {Screen=Mode.Done;Play(Returned?Cue.Return:NewLevel?Cue.Level:Cue.Success);}
        }
        void Transfer(bool sendBack=false)
        {
            if(R==null||R.stage!=S||S>=Limit)return;
            if(sendBack&&(Target<1||Target>=S))return;
            LastStage=S;Returned=sendBack;
            Award=!sendBack&&(R.earned&(1<<S))==0?25:0;
            NewLevel=(P.xp+Award)/1000>P.xp/1000;
            P.xp+=Award;
            if(!sendBack)R.earned|=1<<S;
            R.stage=sendBack?Target:S+1;
            R.checks=R.upsideDown=0;R.captured=false;
            R.issue=sendBack?Problems[Reason]:"";
            P.history.Insert(0,Modules[M]+"   /   "+R.Name+"   /   "+Title+(sendBack?"   >   "+Steps[M][Target]+"   /   "+R.issue:"   +"+Award+" XP"));
            if(P.history.Count>150)P.history.RemoveAt(150);
            Dirty=true;
            Start(sendBack?Effect.Return:Effect.Dispatch,sendBack?Cue.Return:Cue.Stamp);
        }
        public void Type(char c)
        {
            if(!CanType||Focus<0)return;
            if(c=='\b'){
                if(M==DataEntry){var m=Marks[Focus];if(m.Length>0)Marks[Focus]=m.Substring(0,m.Length-1);}
                else if(Code.Length>0)Code=Code.Substring(0,Code.Length-1);
            } else if(M==DataEntry){
                if(c>='0'&&c<='9'&&Marks[Focus].Length<5)Marks[Focus]+=c;
            } else if((char.IsLetterOrDigit(c)||c=='_')&&Code.Length<32) Code+=char.ToUpperInvariant(c);
            Warning=0;
        }
        public void Press(string action)
        {
            if(string.IsNullOrEmpty(action))return;
            if(Busy){
                if(Motion!=Effect.Read || !(action=="back"||action.StartsWith("station:")||action.StartsWith("job:")||action.StartsWith("order:")||action.StartsWith("customer:")))return;
                Motion=Effect.None;
            }
            string[] parts=action.Split(':');string key=parts[0];
            int n=0;if(parts.Length>1&&!int.TryParse(parts[1],out n))return;
            if(Cases.Active&&key!="sound"){Play(Cases.Press(key,n,P.quiet));return;}
            if(key=="redact"){
                Cases.Show(M==BodyCam?6:M<2?Sheet(Review&&Screen==Mode.Task?Page:0):0);
                Play(Cue.Rail);return;
            }
            if(!Cases.Active){Clear();Highlight=1;}
            if(key=="sound"){P.mute=!P.mute;Dirty=true;Play(Cue.Click);return;}
            if(key=="motion"){P.quiet=!P.quiet;Dirty=true;Play(Cue.Click);return;}
            if(key=="station"){Go(M,n);return;}
            if(key=="workspace"){if(n>=0&&n<Modules.Length)Go(n,0);return;}
            if(key=="back"){
                if(Screen==Mode.Problem){Screen=Mode.Task;}
                else if(Screen==Mode.Reset)Screen=Mode.Settings;
                else if(Screen==Mode.Select)Screen=Mode.Menu;
                else Go(M,S,R==null?-1:R.id);
                Play(Cue.Click);return;
            }
            if(key=="menu"){Screen=Mode.Menu;Play(Cue.Click);return;}
            if(key=="settings"){Screen=Mode.Settings;Play(Cue.Click);return;}
            if(key=="history"){LogOffset=0;Screen=Mode.Log;Play(Cue.Click);return;}
            if(Screen==Mode.Log&&key=="log"){
                LogOffset=Math.Max(0,Math.Min(P.history.Count-6,LogOffset+n));return;
            }
            if(Screen==Mode.Settings){
                if(key=="participant"){
                    P.participant=!P.participant;
                    if(S>=Limit){Go(M,Limit-1);Screen=Mode.Settings;}
                }
                if(key=="volume"){P.volume=Math.Max(0,Math.Min(100,P.volume+n*5));P.mute=P.volume==0;}
                if(key=="reset")Screen=Mode.Reset;
                Dirty=true; Play(Cue.Click);return;
            }
            if(Screen==Mode.Reset&&key=="erase"){
                var old=P;P=Profile.Demo();P.volume=old.volume;P.mute=old.mute;P.quiet=old.quiet;P.participant=old.participant;
                Go(0,3,120);return;
            }
            if(Screen==Mode.Intake){
                if(key=="client")IntakeClient=Wrap(IntakeClient+n,2);
                if(key=="number")IntakeOrder=Wrap(IntakeOrder+n,2);
                if(key=="delivery")Delivery=Wrap(Delivery+n,3);
                if(key=="create"){
                    var job=P.Add(M,0,P.serial++,IntakeClient,IntakeClient==0?480+IntakeOrder:483+IntakeOrder);
                    P.history.Insert(0,"Intake   /   "+Customers[IntakeClient]+"   /   "+job.Name+"   /   "+Services[Delivery]);
                    Go(M,0,job.id);
                }
                Play(Cue.Click);return;
            }
            if(Screen==Mode.Done){
                if(key=="next"&&CanNext)Go(M,R.stage,R.id);
                else if(key=="again")Go(M,S);
                return;
            }
            if(Screen==Mode.Select){
                if(key=="intake"&&M<2){Screen=Mode.Intake;Play(Cue.Click);return;}
                if(R==null){
                    if(key=="sample"){Pick(P.Add(M,S,P.serial++));Play(Cue.Select);}
                    return;
                }
                if(key=="job"||key=="customer"||key=="order"){Cycle(key,n);return;}
                if(key=="format"){R.format=1-R.format;Dirty=true;Play(Cue.Select);}
                if(key=="edit"&&CanType){Focus=0;Play(Cue.Click);}
                if(key=="scan"&&M<2){Code=R.Code;Start(Effect.Read,Cue.Laser);}
                if(key=="open"){
                    if(M>=2)Open();
                    else if(Code==R.Code)Start(Effect.Read,Cue.Laser);
                    else {Focus=0;Error("Code mismatch. Check the selected item.");}
                }
                return;
            }
            if(R==null)return;
            if(Screen==Mode.Problem){
                if(key=="reason")Reason=Wrap(Reason+n,Problems.Length);
                else if(key=="target"&&S==4)Target=Target==2?3:2;
                else if(key=="return") {Transfer(true);return;}
                Play(Cue.Click);return;
            }
            if(Screen!=Mode.Task)return;
            if(key=="problem"&&M<2&&S>=2){Target=S==2?1:2;Reason=0;Screen=Mode.Problem;Play(Cue.Click);return;}
            if(Review){
                if(key=="page"&&n>=0&&n<3){Page=n;Flip=0;Play(Cue.Page);}
                if(key=="rotate"){R.upsideDown^=1<<Page;R.checks&=~(1<<Page);Flip=0;Dirty=true;Play(Cue.Page);}
                if(key=="confirm"){
                    if((R.upsideDown&(1<<Page))!=0){Error("Rotate the sheet upright first.");return;}
                    if(R.checks==7){Transfer();return;}
                    R.checks|=1<<Page;Dirty=true;Play(Cue.Check);
                    for(int i=0;i<3;i++)if(!IsChecked(i)){Page=i;Flip=0;break;}
                }
                return;
            }
            if(M<2&&S==0&&key=="cover"){R.covered=true;Dirty=true;Play(Cue.Laser);return;}
            if(M<2&&S==2&&key=="capture"){if(R.captured)Transfer();else Start(Effect.Capture,Cue.Laser);return;}
            if(M==DataEntry&&S==1){
                if(key=="edit"&&n>=0&&n<4){Focus=n;Play(Cue.Click);}
                if(key=="submit"){
                    for(int i=0;i<4;i++)if(Marks[i]!=R.Values[i].ToString()){Focus=i;Error("Check the highlighted entry against the sample.");return;}
                    Transfer();
                }
                return;
            }
            if(M==BodyCam&&S<2){
                if(key=="match"){Match=Wrap(Match+n,3);Play(Cue.Select);}
                if(key=="submit"){
                    if(MatchText!=(S==0?R.Site:"C-"+R.id))Error("The selection needs to match the sample.");
                    else Transfer();
                }
                return;
            }
            var list=Checklist;
            if(list==null)return;
            if(key=="check"&&n>=0&&n<list.Length){R.checks^=1<<n;Dirty=true;Play(Cue.Check);}
            if(key=="submit"){
                if(R.checks!=(1<<list.Length)-1)Error("Complete every check first.");
                else Transfer();
            }
        }
    }
}

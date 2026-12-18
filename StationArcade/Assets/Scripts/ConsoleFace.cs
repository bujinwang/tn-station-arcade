using System;
using System.Collections.Generic;

namespace StationArcade
{
    public enum DrawKind { Plate, Text, QR, Line, Icon, Media, Target }
    public struct PanelElement
    {
        public DrawKind kind;
        public float x,y,w,h;
        public int ink,font,style;
        public string label,key;
        public bool Holds(float px,float py){return px>=x&&py>=y&&px<x+w&&py<y+h;}
    }
    // A single layout drives keyboard navigation, pointer hit testing and the 16:9 HUD.
    public sealed partial class ConsoleFace
    {
        public readonly List<PanelElement> Items=new List<PanelElement>(170);
        public readonly List<string> Actions=new List<string>();
        const int Paper=0xf5f9ff,Soft=0xb8c9e6, Cyan=0x5ffff0, Ice=0x7bbaff,Gold=0xffce69,Red=0xff91a6;
        const int Navy=0x0a1023,Layer=0x152340,Steel=0x293c60, Rim=0x405676;
        const int L=994,W=534;
        public string Primary="", Hover="";
        public string Title="Station Arcade";
        Flow f;
        int c;
        public string At(float px,float py)
        {
            for(int i=Items.Count-1;i>=0;i--)if(Items[i].key!=null&&Items[i].Holds(px,py))return Items[i].key;
            return null;
        }
        // Use the parent plate for icons, text and the embedded QR image. A
        // separate button can invoke the same action and still have its own cue.
        public int HoverRegion(float x,float y)
        {
            for(int i=Items.Count-1;i>=0;i--){
                var item=Items[i];
                if(item.kind==DrawKind.Plate && item.key!=null && item.Holds(x,y))
                    return 1+(int)item.x+1600*(int)item.y;
            }
            return 0;
        }
        void Element(DrawKind kind,float x,float y,float w,float h,int ink,string text=null,int font=0,int style=0,string action=null)
        {
            Items.Add(new PanelElement{kind=kind,x=x,y=y,w=w,h=h,ink=ink,label=text,font=font,style=style,key=action});
            if(action!=null&&!Actions.Contains(action))Actions.Add(action);
        }
        void Plate(float x,float y,float w,float h,int color,string action=null)
        {Element(DrawKind.Plate,x,y,w,h,color,null,0,0,action);}
        void Line(float x,float y,float w,float h,int color)
        {Element(DrawKind.Line,x,y,w,h,color);}
        void Text(string value,float x,float y,int size,int ink=Paper,float width=500,int style=0)
        {Element(DrawKind.Text,x,y,width,size+9,ink,value,size,style);}
        void Center(string value,float x,float y,int size,int ink,float width)
        {Text(value,x,y,size,ink,width,3);}
        void Frame(float x,float y,float w,float h,int fill,int rim,string key)
        {
            Plate(x,y+4,w,h,0x050a18);
            Plate(x,y,w,h,key!=null&&key==Hover?Paper:rim);
            Plate(x+1,y+1,w-2,h-2,fill,key);
            if(key!=null&&key==Hover)Line(x+15,y+1,w-30,3,Cyan);
        }
        void Button(string key,string text,int x,int y,int w,int h=56,bool main=false,int tone=0)
        {
            if(main)Primary=key;
            int color=tone!=0?tone:main?Cyan:Steel;
            if(main&&tone==0)Plate(x,y+5,w,h,0x177d84);
            Frame(x,y,w,h,color,main?0xb6fff5:Rim,key);
            Center(text,x+9,y+(h-29)*.5f,20,main?Navy:Paper,w-18);
        }
        void Pair(string a,string left,string b,string right)
        {
            Button(a,left,L,670,202);
            Button(b,right,L+215,670,W-215,56,true);
        }
        void Wide(string key,string value){Button(key,value,L,670,W,56,true);}
        static readonly string[][] Pictures={
            new[]{"cover","folder","scanner","verify","shield"},
            new[]{"cargo","reel","projector","film","shield"},
            new[]{"drive","keypad"},new[]{"camera","folder","bars"}
        };
        string Icon(string key)
        {
            switch(key){
                case "client":case "customer":return "archive";
                case "number":case "order":return "cargo";
                case "reason":return "alarm";
                case "target":return "verify";
                case "format":return f.Film?"projector":"scanner";
                case "job":return new[]{"folder","reel","keypad","camera"}[f.M];
                case "match":return "camera";
                case "volume":return "bars";
                default:return "drive";
            }
        }
        void Field(string key,string title,string value,int y,int idx=-1,int count=2,int hue=Ice)
        {
            bool many=count>1;
            Frame(L,y,W,67,Layer,Hover==key+":1"?hue:Rim,many?key+":1":null);
            Line(L+2,y+13,3,41,hue);
            Element(DrawKind.Icon,L+9,y+1,65,65,Paper,Icon(key));
            Text(title.ToUpperInvariant()+(idx>=0?"     "+(idx+1)+" / "+count:""),L+84,y+5,14,hue,325,1);
            Text(value,L+84,y+25,22,Paper,many?331:361,1);
            if(many){
                Button(key+":-1","<",L+W-109,y+10,44,44);
                Button(key+":1",">",L+W-56,y+10,44,44);
            }else Text("LINKED",L+W-78,y+23,13,Soft,69,1);
        }
        void Selector(string k,string title,string value,int y,int hue){
            var choices=f.Choices(k);Field(k,title,value,y,f.Position(k,choices),choices.Count,hue);
        }
        void Header(string tag,string title,string desc)
        {
            Text(tag.ToUpperInvariant(),L,128,16,c,W,1);
            Text(title,L,158,39,Paper,W-84,1);
            Text(desc,L,216,18,Soft,W);
        }
        void Row(string text,int y,int color=Paper){Text(text,L+3,y,20,color,W-6);}
        void Check(int n,string text,int y)
        {
            bool done=f.IsChecked(n);
            Frame(L,y,W,64,done?0x123f49:Layer,done?Cyan:Rim,"check:"+n);
            Plate(L+15,y+13,38,38,done?Cyan:Steel);
            Center(done?"OK":(n+1).ToString(),L+15,y+20,15,done?Navy:Paper,38);
            Text(text,L+69,y+17,19,done?Cyan:Paper,W-80,1);
        }
        public void Compose(Flow flow,string hover="")
        {
            f=flow;c=Workshop.Accent(f.S);Hover=hover;Items.Clear();Actions.Clear();Primary="";
            if(f.Cases.Active){CaseDesk();return;}
            var p=f.P;var r=f.R;
            Line(0,0,1600,85,Navy);Line(0,84,1600,2,Steel);
            for(int i=0;i<3;i++)Plate(40+i*13,34-i*7,9,28+i*3,i==2?Cyan:Ice);
            Text(Title,91,23,28,Paper,277,1);
            Button("menu",Flow.Modules[f.M]+"   +",370,17,338,49);
            int xp=p.xp%1000;
            Button("redact","Redact",722,17,107,49,false,0x116058);
            Text("LV "+(4+p.xp/1000),852,16,16,Gold,57,1);
            Text(xp+" / 1000 XP",898,16,16,Soft,162,1);
            Line(852,51,179,6,Rim);Line(852,51,.179f*xp,6,Cyan);
            Button("history","Activity",1062,17,119,49);
            Button("sound",p.mute?"Muted":"Sound on",1193,17,128,49);
            Button("motion",p.quiet?"Still":"Motion",1333,17,111,49);
            Button("settings","Setup",1456,17,109,49);
            Plate(42,113,344,40,Navy);
            Line(44,121,4,24,c);
            Text("PRACTICE   /   STATION  0"+(f.S+1)+"   OF   0"+f.Limit,60,121,16,c,315,1);
            if(f.Screen==Mode.Select||f.Screen==Mode.Task){
                string tip=f.Screen==Mode.Select&&r!=null?(f.M<2?"Select the center item to scan":"Select the equipment to start"):
                    f.Review?"Pick a sheet  /  Tap the center to rotate":"Drag the machine to orbit";
                Plate(49,701,460,44,Navy);Text(tip,69,709,18,Soft,427);
                if(f.M<2&&f.Screen==Mode.Select)Button("intake","+  Intake",773,695,155,49);
                if(f.Screen==Mode.Task&&f.M<2&&f.S>=2)Button("back","Save & exit",752,695,176,49);
            }
            Frame(959,105,604,654,0x0e1932,Rim,null);
            Line(993,105,129,4,c);
            Element(DrawKind.Icon,1459,152,70,62,Paper, Pictures[f.M][f.S]);
            switch(f.Screen){
                case Mode.Select: Selection();break;
                case Mode.Task: Task();break;
                case Mode.Problem:
                    Header("Exception   /   "+r.Name,"Return for rework","Save a reason and choose the receiving station.");
                    Field("reason","Reason",Flow.Problems[f.Reason],289,f.Reason,Flow.Problems.Length,Red);
                    Field("target","Return to",Flow.Steps[f.M][f.Target],389,-1,f.S==4?2:1);
                    Row("No XP is awarded on a return.",500,Soft);
                    Pair("back","Cancel","return","Send for rework");break;
                case Mode.Done:
                    Header(f.Returned?"Rework recorded":f.NewLevel?"Level up":"Station complete",
                        f.Returned?"Item returned":"Work delivered",r.Name+"   /   "+f.Title);
                    Text(f.Returned?"Rework":f.Award==0?"Completed":"+"+f.Award+" XP",L,301,53,f.Returned?Red:Gold,W,1);
                    Row(r.stage==Flow.Steps[f.M].Length?"This item is complete.":"Sent to "+Flow.Steps[f.M][r.stage]+".",393);
                    Row(f.Queue(f.S).Count+" more waiting at this station.",436,Soft);
                    if(f.CanNext)Pair("again","Next item","next","Open "+Flow.Steps[f.M][r.stage]);else Wide("again","Next item");
                    break;
                case Mode.Menu:
                    Header("Practice   /   Main menu","Workspaces","Choose a workflow. Saved work stays in its queue.");
                    for(int i=0;i<Flow.Modules.Length;i++)Button("workspace:"+i,"0"+(i+1)+"     "+Flow.Modules[i]+"    /    "+Flow.Steps[i].Length+" stations",L,278+i*91,W,70,false,i==f.M?0x245585:Steel);
                    Wide("back","Resume");break;
                case Mode.Settings:
                    Header("Local preferences","Operator setup","These preferences are stored on this device.");
                    Field("volume","Effects volume",p.volume+" %",270);
                    Button("motion",p.quiet?"Resume motion":"Reduce motion",L,362,W);
                    Button("participant",p.participant?"View   /   Participant":"View   /   Full practice",L,437,W);
                    Row("Participant view hides both quality control stations.",513,Soft);
                    Button("reset","Reset simulation",L,568,W,53,false,0x693047);
                    Wide("back","Save and close");break;
                case Mode.Reset:
                    Header("Local practice data","Reset this profile?","This clears sample progress and restores the queues.");
                    Pair("back","Cancel","erase","Reset simulation");Primary="";break;
                case Mode.Log:
                    Header("Progress   /   "+p.xp+" XP","Activity","Latest handoffs and returns on this device");
                    if(p.history.Count==0)Row("Your first completed step will appear here.",300,Soft);
                    for(int i=0;i<6&&i+f.LogOffset<p.history.Count;i++){
                        Text(p.history[f.LogOffset+i],L,278+i*53,17,Paper,W);Line(L,316+i*53,W,1,Rim);
                    }
                    if(p.history.Count>6){Button("log:-6","Newer",L,598,243,43);Button("log:6","Older",L+260,598,W-260,43);}
                    Wide("back","Back to work");break;
                case Mode.Intake:
                    Header("Simulation   /   Intake","Receive a box","Add one sample to the first station.");
                    Field("client","Customer",Flow.Customers[f.IntakeClient],274);
                    Field("number","Order","ORD-"+((f.IntakeClient==0?480:483)+f.IntakeOrder),368);
                    Field("delivery","Delivery",Flow.Services[f.Delivery],462);
                    Pair("back","Cancel","create","Receive box");break;
            }
            if(f.Warning>0){Plate(L-2,617,W+4,43,0x502239);Text(f.Message,L+10,624,17,0xffccdc,W-20,1);}
            if(f.Busy){
                Plate(975,609,576,139,Navy);
                Center(f.Motion==Effect.Read?"Reading tag":f.Motion==Effect.Capture?"Capturing 3 "+(f.Film?"frames":"pages"):f.Motion==Effect.Return?"Routing for rework":"Handing off",L,637,22,Cyan,W);
                Line(L,700,W,6,Steel);Line(L,700,W*f.Phase,6,Cyan);
            }
            Line(0,785,1600,115,Navy);Line(0,785,1600,2,Rim);
            int stride=1518/f.Limit;
            for(int i=0;i<f.Limit;i++){
                int x=46+i*stride;
                bool on=i==f.S;
                Frame(x,802,stride-14,73,on?0x183957:Layer,on?c:Rim,"station:"+i);
                Element(DrawKind.Icon,x+5,805,65,65,Paper,Pictures[f.M][i]);
                Text(Flow.Steps[f.M][i],x+72,811,20,on?Cyan:Paper,stride-101,1);
                Text(f.Queue(i).Count+" waiting",x+72,839,16,Soft,stride-101);
            }
        }
        void Selection()
        {
            var r=f.R;
            if(r==null){
                Header("Practice   /   Queue clear",f.Title,"No items are waiting at this station.");
                Wide("sample","Add sample item");return;
            }
            string[][] hints={
                new[]{"Check the order and generate its cover.","Get the folder ready for scanning.","Choose a scanner and capture the prepared sheets.","Check page order, clarity and orientation.","Approve verified work or send it back for rework."},
                new[]{"Match a reel to an order.","Inspect the film before scanning.","Load the reel and capture three frames.","Check frame order, alignment and clarity.","Approve the reel or return it for rework."},
                new[]{"Check the exam file and import its sample row.","Enter marks from the sample row."},
                new[]{"Match the recording location.","Link a sample recording to the correct case.","Review the case totals."}
            };
            Header("Queue    /    "+f.Waiting+" waiting"+(f.S==4?" for this customer":""),f.Title,r.issue!=""?"Rework requested    /    "+r.issue:hints[f.M][f.S]);
            int y=262;
            if(f.M<2&&f.S==4){Selector("customer","Customer",Flow.Customers[r.customer],y,Cyan);y+=77;}
            else if(f.M<2&&f.S!=2){Field("customer","Customer",Flow.Customers[r.customer],y,-1,1,Cyan);y+=77;}
            if(f.Filter){Selector("order","Order","ORD-"+r.order,y,0xc3a5ff);y+=77;}
            else if(f.M<2){Field("order","Order","ORD-"+r.order,y,-1,1,0xc3a5ff);y+=77;}
            Selector("job",f.M<2?"Work item":"Assignment",r.Name+(f.M<2?"    /    Box "+r.Box:"")+(r.checks>0?"    /    Saved":""),y,Gold);
            y+=77;
            if(f.M>=2){Row("Practice with sample records only.",y+30,Soft);Wide("open","Open assignment");return;}
            if(f.S==2){Field("format",f.Film?"Film format":"Scanner format",f.Format,y,r.format,2);y+=77;}
            Frame(L,494,W,91,0x132e43,0x317e91,"scan");
            Element(DrawKind.QR,L+13,502,75,75,Paper,r.Code,0,0,"scan");
            Text("SAMPLE QR     /     TAP OR DRAG TO READER",L+110,507,14,Cyan,411,1);
            Text(r.Code,L+110,533,23,Paper,407,1);
            Frame(L,597,W,55,Navy,f.Focus==0?Cyan:Rim,"edit:0");
            Text(f.Code==""&&f.Focus<0?"Scan or enter the code":f.Code+(f.Focus==0?"|":""),L+17,610,20,f.Code==""?Soft:Paper,W-34);
            Button("open","Submit code",L+317,670,W-317);Button("scan","Simulate QR scan",L,670,304,56,true);
            if(f.Focus==0||f.Code!="")Primary="open";
        }
        void Task()
        {
            var r=f.R;
            Header("In progress   /   "+r.Name,f.Title,f.M<2?Flow.Customers[r.customer]+"     /     ORD-"+r.order+"     /     Box "+r.Box:Flow.Modules[f.M]);
            if(f.Review){
                Row(f.PageName+" "+(f.Page+1)+" of 3     /     "+Redaction.Names[f.Sheet(f.Page)],280);
                Row("Check the order, sharpness and orientation.",326,Soft);
                for(int i=0;i<3;i++)Button("page:"+i,(f.IsChecked(i)?"OK   ":"")+f.PageName+" "+(i+1),L+i*182,395,169,64,false,i==f.Page?0x24588e:f.IsChecked(i)?0x166253:Steel);
                Button("rotate","Rotate 180 degrees",L,486,W,54);
                Row(Flow.Bits(r.checks)+" of 3 checked",561,Cyan);
                Pair("problem",f.S==4?"Rework":"Report issue","confirm",r.checks==7?(f.S==4?"Approve":"Finish review"):"Confirm "+f.PageName.ToLowerInvariant());
                return;
            }
            if(f.M<2&&f.S==0&&!r.covered){
                Element(DrawKind.QR,L+152,282,230,230,Paper,r.Code);
                Center(r.Code,L,536,23,Paper,W);Pair("back","Change box","cover","Generate cover");return;
            }
            if(f.M<2&&f.S==2){
                Row(f.Format,278,Cyan);
                Row(r.captured?(f.Film?"3 frames captured":"3 pages captured   /   OCR complete"):"Ready to capture three "+(f.Film?"frames":"pages"),350);
                for(int j=0;j<3;j++){
                    float x=L+j*181;
                    Frame(x,420,169,105,Layer,r.captured?Cyan:Rim,null);
                    Center("0"+(j+1),x,451,29,r.captured?Cyan:Soft,169);
                    if(r.captured||f.Motion==Effect.Capture&&3*f.Phase>=j+1)Line(x+9,512,151,5,Cyan);
                }
                Pair("problem","Report issue","capture",r.captured?(f.Film?"Send to processing":"Send to verification"):"Start capture");return;
            }
            if(f.M==Flow.DataEntry&&f.S==1){
                Row("Sample ID and marks",273,Soft);Row(string.Join("      /      ",r.Values),315,Cyan);
                for(int i=0;i<4;i++){
                    int x=L+i*135;
                    Text(i==0?"Exam ID":"Mark "+i,x,393,16,Soft,115);
                    Frame(x,430,124,69,Navy,f.Focus==i?Cyan:Rim,"edit:"+i);
                    Center(f.Marks[i]+(f.Focus==i?"|":""),x,445,25,Paper,124);
                }
                Row("Use Tab to move between entries.",532,Soft);
                Pair("back","Save & exit","submit","Save marks");return;
            }
            if(f.M==Flow.BodyCam&&f.S<2){
                Row("Recording    /    EV-"+r.id,280,Ice);
                Row("Location    /    "+r.Site,333);Row("Case    /    C-"+r.id,375);
                Field("match",f.S==0?"Location":"Case number",f.MatchText,466,f.Match,3);
                Pair("back","Exit","submit",f.S==0?"Import sample":"Link case");return;
            }
            string detail=f.M==0?r.Code:f.M==1?"Reel "+r.id+"     /     Inspect the film":
                f.M==Flow.DataEntry?"Exam-"+r.id+".csv     /     Version A":"1 imported   /   1 linked   /   0 unmatched";
            Row(detail,265,Cyan);
            if(f.M==Flow.DataEntry)Row(string.Join("     /     ",r.Values),303);
            var list=f.Checklist;
            if(list!=null)for(int i=0;i<list.Length;i++)Check(i,list[i],357+i*82);
            Pair("back","Save & exit","submit",f.M<2?(f.S==0?"Cover placed":"Finish preparation"):f.M==Flow.DataEntry?"Import sample":"Finish review");
        }
    }
}

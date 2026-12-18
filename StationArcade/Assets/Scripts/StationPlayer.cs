using UnityEngine;
using System;
using System.Collections.Generic;
using U=UnityEngine;

namespace StationArcade
{
    [DisallowMultipleComponent]
    public sealed class StationPlayer : MonoBehaviour
    {
        [SerializeField] string displayName="Station Arcade";
        [SerializeField] string firstCustomer="EPS training";
        [SerializeField] string secondCustomer="Finch & Quill Law";
        [SerializeField] string profileKey="station.training.profile.1";
        sealed class Slot
        {
            public GameObject obj;
            public MeshFilter shape;
            public MeshRenderer renderer;
            public BoxCollider hit;
            public string action;
            public int geometry=-1;
            public Material finish;
        }
        readonly Workshop room=new Workshop();
        readonly ConsoleFace desk=new ConsoleFace();
        readonly List<Slot> slots=new List<Slot>();
        readonly Dictionary<Collider,Slot> targets=new Dictionary<Collider,Slot>();
        readonly Dictionary<int,Mesh> models=new Dictionary<int,Mesh>();
        readonly Dictionary<long,Material> finishes=new Dictionary<long,Material>();
        readonly Dictionary<Cue,AudioClip> tones=new Dictionary<Cue,AudioClip>();
        readonly Dictionary<int,GUIStyle> fonts=new Dictionary<int,GUIStyle>();
        readonly Dictionary<string,Texture2D> iconCache=new Dictionary<string,Texture2D>();
        Flow flow;
        Camera eye;
        Shader shader;
        AudioSource speaker, machine;
        Texture2D tag,plate,frameTexture;
        byte[][] clipFrames;
        int clipIndex=-1,frameIndex=-1;
        string code="",held,hover,keyboard;
        bool confirmHeld;
        bool pressed,dragging,scanner,dirtyView=true;
        Vector2 origin,last,pointer,mouse;
        bool haveMouse;
        float zoom,yaw,aim,scale,ox,oy;
        int visible;

        // Also supports Play from an empty default scene after the first import.
        [RuntimeInitializeOnLoadMethod(RuntimeInitializeLoadType.AfterSceneLoad)]
        static void Boot()
        {
            if(U.Object.FindFirstObjectByType<StationPlayer>()==null)
                new GameObject("Station").AddComponent<StationPlayer>();
        }
        static Vector3 Vec(V p){return new Vector3(p.x,p.y,p.z);}
        static Color RGB(int value){return new Color((value>>16&255)/255f,(value>>8&255)/255f,(value&255)/255f,1);}
        static Quaternion Orientation(Pose frame){return Quaternion.LookRotation(Vec(frame.forward),Vec(frame.up));}
        string OperatorProfileKey {get{return profileKey+".operators";}}
        void Awake()
        {
            shader=Resources.Load<Shader>("Finish");
            if(shader==null)throw new InvalidOperationException("The station finish shader is missing.");
            Profile restored=null;
            try {
                bool legacy=!PlayerPrefs.HasKey(OperatorProfileKey);
                string key=legacy?profileKey:OperatorProfileKey;
                if(PlayerPrefs.HasKey(key))restored=JsonUtility.FromJson<Profile>(PlayerPrefs.GetString(key));
                if(restored!=null&&(restored.jobs==null||restored.history==null||restored.jobs.Count==0))restored=null;
                if(legacy&&restored!=null)restored.ImportLegacyWorkspaces();
            }catch(ArgumentException){restored=null;}
            Flow.Customers[0]=string.IsNullOrWhiteSpace(firstCustomer)?"EPS training":firstCustomer.Trim();
            Flow.Customers[1]=string.IsNullOrWhiteSpace(secondCustomer)?"Finch & Quill Law":secondCustomer.Trim();
            flow=new Flow(restored);
            desk.Title=string.IsNullOrWhiteSpace(displayName)?"Station Arcade":displayName;
            Application.targetFrameRate=60;
            eye=Camera.main;
            if(eye==null){
                eye=new GameObject("Station camera").AddComponent<Camera>();
                eye.tag="MainCamera";
            }
            eye.orthographic=false;eye.fieldOfView=Workshop.Fov;
            eye.clearFlags=CameraClearFlags.SolidColor;eye.backgroundColor=RGB(0x091327);
            eye.nearClipPlane=.1f;eye.farClipPlane=85;
            if(U.Object.FindFirstObjectByType<AudioListener>()==null)eye.gameObject.AddComponent<AudioListener>();
            speaker=gameObject.AddComponent<AudioSource>();
            machine=new GameObject("Conveyor audio").AddComponent<AudioSource>();
            machine.transform.SetParent(transform,false);
            machine.transform.localPosition=new Vector3(-2.32f,1,0);
            machine.spatialBlend=.65f;machine.minDistance=12;machine.maxDistance=28;
            machine.rolloffMode=AudioRolloffMode.Linear;
            foreach(Cue note in Enum.GetValues(typeof(Cue))){
                var samples=SoundBank.Samples(note);
                var clip=AudioClip.Create(note.ToString(),samples.Length,1,SoundBank.Rate,false);
                clip.SetData(samples,0);tones.Add(note,clip);
            }
            tag=new Texture2D(33,33,TextureFormat.RGBA32,false);
            tag.filterMode=FilterMode.Point;tag.wrapMode=TextureWrapMode.Clamp;
            plate=new Texture2D(64,64,TextureFormat.RGBA32,false);
            for(int y=0;y<64;y++)for(int x=0;x<64;x++){
                int edge=Math.Min(x,63-x)+Math.Min(y,63-y);
                float t=.93f+.07f*y/63f;
                plate.SetPixel(x,y,new Color(t,t,t,Mathf.Clamp01(edge-2)));
            }
            plate.wrapMode=TextureWrapMode.Clamp;plate.Apply();
            Layout();DrawRoom();
        }
        void Layout()
        {
            if(Screen.width<1||Screen.height<1)return;
            scale=Mathf.Min(Screen.width/1600f,Screen.height/900f);
            ox=(Screen.width-1600*scale)/2;oy=(Screen.height-900*scale)/2;
            eye.rect=new Rect(ox/Screen.width,oy/Screen.height,1600*scale/Screen.width,900*scale/Screen.height);
            eye.aspect=16f/9;
        }
        void DrawTag()
        {
            if(flow.R==null||code==flow.R.Code)return;
            code=flow.R.Code;
            var pixels=TagCode.Make(code);
            for(int j=0;j<33;j++)for(int i=0;i<33;i++){
                bool dot=i>=4&&j>=4&&i<29&&j<29&&pixels[i-4,j-4];
                tag.SetPixel(i,32-j,dot?RGB(0x08152a):Color.white);
            }
            tag.Apply();
        }
        Mesh Model(Part part,int id)
        {
            Mesh mesh;
            if(models.TryGetValue(id,out mesh))return mesh;
            Solid geo=Solid.For(part);
            mesh=new Mesh {name=part.kind.ToString()};
            var verts=new Vector3[geo.Points.Count]; var normals=new Vector3[verts.Length]; var uv=new Vector2[verts.Length];
            for(int i=0;i<verts.Length;i++){
                verts[i]=Vec(geo.Points[i]);normals[i]=Vec(geo.Normals[i]);
                uv[i]=new Vector2(.5f+verts[i].x,.5f+verts[i].y);
            }
            mesh.vertices=verts;mesh.normals=normals;mesh.uv=uv;mesh.triangles=geo.Triangles.ToArray();
            mesh.RecalculateBounds();models.Add(id,mesh);return mesh;
        }
        Material Finish(Part part)
        {
            long id=part.rgb+((long)Mathf.RoundToInt(part.light*100)<<26);
            if(part.art!=null)id=part.art=="tag"?-1:-2-(part.art[5]-'0');
            Material mat;
            if(finishes.TryGetValue(id,out mat))return mat;
            mat=new Material(shader);mat.name="Finish "+id;
            mat.SetColor("_Base",RGB(part.rgb));mat.SetFloat("_Lamp",part.light);
            if(part.art!=null){
                mat.SetFloat("_Paper",1);
                mat.SetTexture("_MainTex",part.art=="tag"?tag:Resources.Load<Texture2D>(part.art));
            }
            finishes.Add(id,mat);return mat;
        }
        Slot NewSlot()
        {
            var o=new GameObject("Part "+slots.Count);
            o.transform.SetParent(transform,false);
            var slot=new Slot{obj=o,shape=o.AddComponent<MeshFilter>(),renderer=o.AddComponent<MeshRenderer>()};
            slots.Add(slot);return slot;
        }
        void DrawRoom()
        {
            room.Draw(flow,yaw,zoom);
            eye.transform.SetPositionAndRotation(Vec(room.Eye.p),Orientation(room.Eye));
            DrawTag();
            int index=0;
            foreach(var part in room.Parts){
                var s=index>=slots.Count?NewSlot():slots[index];
                if(!s.obj.activeSelf)s.obj.SetActive(true);
                int id=Solid.ID(part);
                if(s.geometry!=id){s.shape.sharedMesh=Model(part,id);s.geometry=id;}
                var finish=Finish(part);
                if(s.finish!=finish){s.renderer.sharedMaterial=finish;s.finish=finish;}
                var tr=s.obj.transform;
                tr.SetPositionAndRotation(Vec(part.pose.p),Orientation(part.pose));
                tr.localScale=Vec(Solid.Scale(part));
                s.action=part.action;
                if(s.action!=null&&s.hit==null){
                    s.hit=s.obj.AddComponent<BoxCollider>();s.hit.size=Vector3.one;s.hit.center=Vector3.zero;
                    targets.Add(s.hit,s);
                }
                if(s.hit!=null)s.hit.enabled=s.action!=null;
                index++;
            }
            for(int k=index;k<visible;k++)slots[k].obj.SetActive(false);
            visible=index;
            desk.Compose(flow,keyboard??hover);
            dirtyView=false;
        }
        // All clips, sources and the restored sound preference are ready after Awake.
        void Start(){flow.StartAudio(Play);}
        void Play(Cue note)
        {
            var source=note==Cue.Rail||note==Cue.Stamp||note==Cue.Laser?machine:speaker;
            source.PlayOneShot(tones[note],flow.P.volume*.01f);
        }
        void Save()
        {
            if(flow==null||!flow.Dirty)return;
            PlayerPrefs.SetString(OperatorProfileKey,JsonUtility.ToJson(flow.P));PlayerPrefs.Save();flow.Dirty=false;
        }
        Texture2D ReviewImage()
        {
            var a=flow.Cases;
            if(!a.Video)return Resources.Load<Texture2D>("sheet"+a.File);
            if(clipIndex!=a.File){
                var item=Resources.Load<TextAsset>("Cases/"+Redaction.Id[a.File]);
                if(item==null)return null;
                var list=new byte[108][];
                using(var reader=new System.IO.BinaryReader(new System.IO.MemoryStream(item.bytes))){
                    for(int n=0;n<list.Length;n++)list[n]=reader.ReadBytes(reader.ReadInt32());
                }
                clipFrames=list;clipIndex=a.File;frameIndex=-1;
            }
            if(frameTexture==null)frameTexture=new Texture2D(2,2,TextureFormat.RGB24,false);
            if(a.Frame!=frameIndex){
                if(!ImageConversion.LoadImage(frameTexture,clipFrames[a.Frame],false))return null;
                frameIndex=a.Frame;
            }
            return frameTexture;
        }
        void SaveMasked()
        {
            var a=flow.Cases;
            if(!a.CanSave)return;
            try {
                string name=Redaction.Id[a.File]+"-masked";
                var asset=Resources.Load<TextAsset>("Cases/"+name);
                if(asset==null)throw new System.IO.FileNotFoundException(name);
                var folder=System.IO.Path.Combine(Application.persistentDataPath,"Masked samples");
                System.IO.Directory.CreateDirectory(folder);
                var path=System.IO.Path.Combine(folder,name+"-"+Guid.NewGuid().ToString("N")+(a.Video?".mp4":".png"));
                using(var file=new System.IO.FileStream(path,System.IO.FileMode.CreateNew)){
                    var bytes=asset.bytes;file.Write(bytes,0,bytes.Length);
                }
                a.LastPath=path;a.Saved|=1<<a.File;a.Message="Masked copy saved. Use Copy file path.";
                flow.Play(Cue.Success);
            }catch(Exception ex){
                a.Message="Unable to write the masked copy.";flow.Play(Cue.Fail);Debug.LogWarning(ex.Message);
            }
        }
        void Update()
        {
            Layout();
            bool animating=flow.Busy||flow.Warning>0||flow.Cases.Playing;
            flow.Tick(Time.unscaledDeltaTime);
            if(flow.P.quiet)yaw=aim;
            else yaw=Mathf.Lerp(yaw,aim,1-Mathf.Exp(-Time.unscaledDeltaTime*13));
            if(flow.Cases.Active){
                if(animating||dirtyView){desk.Compose(flow,keyboard??hover);dirtyView=false;}
            }else if(!flow.P.quiet||animating||dirtyView)DrawRoom();
#if ENABLE_LEGACY_INPUT_MANAGER
            // Player builds need a physical pointer sample even when the editor's
            // IMGUI MouseMove event is absent. Never retrigger on camera motion.
            if(Application.isFocused && Input.mousePresent && Input.touchCount==0){
                Vector3 pos=Input.mousePosition;
                TrackMouse(new Vector2(pos.x,Screen.height-pos.y),
                    Input.GetMouseButton(0)||Input.GetMouseButton(1)||Input.GetMouseButton(2));
            }
#endif
            Save();
        }
        void OnApplicationFocus(bool focused)
        {
            if(focused)return;
            haveMouse=false;pressed=false;dragging=false;confirmHeld=false;hover=null;
            if(flow!=null)flow.SuppressHover(Time.unscaledTime);
            Save();
        }
        void OnApplicationQuit(){Save();}
        void OnDestroy()
        {
            foreach(var pair in models)Destroy(pair.Value);
            foreach(var pair in finishes)Destroy(pair.Value);
            foreach(var pair in tones)Destroy(pair.Value);
            if(tag!=null)Destroy(tag);
            if(plate!=null)Destroy(plate);
            if(frameTexture!=null)Destroy(frameTexture);
        }
        void Act(string id)
        {
            if(id==null)return;
            if(id.StartsWith("station:")||id.StartsWith("workspace:")){aim=0;zoom=0;}
            if(flow.Cases.Active&&id=="saveMask")SaveMasked();
            else if(flow.Cases.Active&&id=="copyPath"&&flow.Cases.LastPath!=""){
                GUIUtility.systemCopyBuffer=flow.Cases.LastPath;flow.Cases.Message="File path copied.";flow.Play(Cue.Click);
            }else flow.Press(id);
            if(flow.P.mute){speaker.Stop();machine.Stop();}
            keyboard=null;hover=null;
            DrawRoom();
            Save();
        }
        string Hit(Vector2 p)
        {
            string button=desk.At(p.x,p.y);
            if(button!=null||flow.Cases.Active)return button;
            if(p.x<0||p.x>953||p.y<87||p.y>782)return null;
            if(flow.Screen!=Mode.Select && flow.Screen!=Mode.Task)return null;
            RaycastHit hit;
            Physics.SyncTransforms();
            Ray ray=eye.ViewportPointToRay(new Vector3(p.x/1600,1-p.y/900,0));
            Slot target;
            if(Physics.Raycast(ray,out hit,70)&&targets.TryGetValue(hit.collider,out target))return target.action;
            return null;
        }
        void TrackMouse(Vector2 pos,bool down)
        {
            if(scale<=0)return;
            if(!haveMouse){mouse=pos;haveMouse=true;return;}
            if(mouse==pos)return;
            mouse=pos;
            if(down||pressed||dragging||flow.Busy)return;
            var p=(pos-new Vector2(ox,oy))/scale;
            string target=Hit(p);
            int region=desk.HoverRegion(p.x,p.y);
            flow.Hover(target,region,Time.unscaledTime);
            string button=region==0?null:target;
            if(keyboard!=null||hover!=button){
                keyboard=null;hover=button;desk.Compose(flow,hover);
            }
        }
        void Pointer(Event e)
        {
            var p=(e.mousePosition-new Vector2(ox,oy))/scale;
            pointer=p;
            if(e.type==EventType.ScrollWheel&&p.x<950){
                zoom=Mathf.Clamp(zoom-e.delta.y*.19f,-1,1.5f);dirtyView=true;e.Use();return;
            }
#if !ENABLE_LEGACY_INPUT_MANAGER
            if(e.type==EventType.MouseMove)TrackMouse(e.mousePosition,false);
#endif
            if(e.type==EventType.MouseDown&&e.button==0){
                flow.SuppressHover(Time.unscaledTime);
                origin=last=p;pressed=true;dragging=false;keyboard=null;
                held=Hit(p);scanner=held=="scan"&&p.x>=990;
                e.Use();
            }else if(e.type==EventType.MouseDrag&&pressed){
                if(Vector2.Distance(origin,p)>7)dragging=true;
                if(dragging&&!flow.Cases.Active&&origin.x<950){
                    aim=Mathf.Clamp(aim-(p.x-last.x)*.098f,-28,28);dirtyView=true;
                }
                last=p;e.Use();
            }else if(e.type==EventType.MouseUp&&pressed){
                pressed=false;
                if(scanner&&dragging){if(desk.At(p.x,p.y)=="edit:0")Act("scan");else flow.Play(Cue.Return);}
                else if(!dragging&&held!=null&&Hit(p)==held)Act(held);
                scanner=false;dragging=false;e.Use();
            }
        }
        void Keys(Event e)
        {
            var k=e.keyCode;
            bool enter=k==KeyCode.Return||k==KeyCode.KeypadEnter;
            if(k==KeyCode.Escape){Act("back");}
            else if(k==KeyCode.F4)Act("redact");
            else if(flow.Cases.Active&&k==KeyCode.Space&&flow.Cases.Video)Act("play");
            else if(flow.Cases.Active&&k==KeyCode.LeftArrow)Act("seek:-18");
            else if(flow.Cases.Active&&k==KeyCode.RightArrow)Act("seek:18");
            else if(flow.Cases.Active&&e.character>='1'&&e.character<='3')Act("mask:"+(e.character-'1'));
            else if(k==KeyCode.F1)Act("menu");
            else if(k==KeyCode.F2)Act("sound");
            else if(k==KeyCode.F3)Act("motion");
            else if(k==KeyCode.Tab&&flow.CanType&&flow.M==Flow.DataEntry){
                Act("edit:"+Flow.Wrap(flow.Focus<0?0:flow.Focus+(e.shift?-1:1),4));
            }
            else if(k==KeyCode.Tab&&desk.Actions.Count>0){
                int at=keyboard==null?-1:desk.Actions.IndexOf(keyboard);
                keyboard=desk.Actions[Flow.Wrap(at+(e.shift?-1:1),desk.Actions.Count)];
                flow.Focus=-1;desk.Compose(flow,keyboard);
            }
            else if((enter||k==KeyCode.Space)&&keyboard!=null)Act(keyboard);
            else if(enter){Act(desk.Primary);}
            else if(flow.CanType&&(flow.Focus>=0||e.character>=' '&&e.character!=' ')){
                if(flow.Focus<0)Act("edit:0");
                if((e.control||e.command)&&k==KeyCode.V){
                    foreach(char ch in GUIUtility.systemCopyBuffer)flow.Type(ch);
                }
                else if(k==KeyCode.Backspace)flow.Type('\b');
                else if(e.character>=' ')flow.Type(e.character);
                desk.Compose(flow);
            }
            else if(k==KeyCode.LeftArrow||k==KeyCode.RightArrow){
                int step=k==KeyCode.LeftArrow?-1:1;
                if(flow.Screen==Mode.Select)Act("job:"+step);
                else if(flow.Screen==Mode.Task&&flow.Review)Act("page:"+Flow.Wrap(flow.Page+step,3));
            }
            else if(k==KeyCode.Space)Act(desk.Primary);
            else return;
            e.Use();
        }
        GUIStyle Letter(int size,int mode)
        {
            GUIStyle style;int id=size*4+mode;
            if(fonts.TryGetValue(id,out style))return style;
            style=new GUIStyle(GUI.skin.label){
                alignment=mode>=2?TextAnchor.MiddleCenter:TextAnchor.MiddleLeft,
                fontSize=size,fontStyle=(mode&1)==1?FontStyle.Bold:FontStyle.Normal,
                padding=new RectOffset(0,0,0,0),wordWrap=false,clipping=TextClipping.Clip,richText=false
            };
            style.normal.textColor=Color.white;style.hover.textColor=Color.white;
            fonts.Add(id,style);return style;
        }
        void OnGUI()
        {
            if(flow==null||scale<=0)return;
            var e=Event.current;
            bool confirm=e.keyCode==KeyCode.Return||e.keyCode==KeyCode.KeypadEnter||e.keyCode==KeyCode.Space;
            if(e.type==EventType.KeyUp&&confirm)confirmHeld=false;
            if(e.type==EventType.KeyDown){
                // Each confirmation takes a new keypress, even if the OS repeats key events.
                if(confirm&&confirmHeld){e.Use();return;}
                if(confirm)confirmHeld=true;
                Keys(e);return;
            }
            if(e.isMouse||e.type==EventType.ScrollWheel)Pointer(e);
            if(e.type!=EventType.Repaint)return;
            var before=GUI.matrix;
            Color prior=GUI.color;
            GUI.color=Color.black;
            if(oy>0){
                GUI.DrawTexture(new Rect(0,0,Screen.width,oy),Texture2D.whiteTexture);
                GUI.DrawTexture(new Rect(0,Screen.height-oy,Screen.width,oy),Texture2D.whiteTexture);
            }
            if(ox>0){
                GUI.DrawTexture(new Rect(0,0,ox,Screen.height),Texture2D.whiteTexture);
                GUI.DrawTexture(new Rect(Screen.width-ox,0,ox,Screen.height),Texture2D.whiteTexture);
            }
            GUI.matrix=Matrix4x4.TRS(new Vector3(ox,oy,0),Quaternion.identity,new Vector3(scale,scale,1));
            foreach(var op in desk.Items){
                Rect r=new Rect(op.x,op.y,op.w,op.h);
                GUI.color=RGB(op.ink);
                if(op.kind==DrawKind.Target)continue;
                if(op.kind==DrawKind.Media){
                    var image=ReviewImage();GUI.color=Color.white;
                    if(image!=null)GUI.DrawTexture(r,image);
                }
                else if(op.kind==DrawKind.Text){
                    int size=op.font;
                    var style=Letter(size,op.style);
                    if(style.CalcSize(new GUIContent(op.label)).x>op.w)
                        style=Letter(Math.Max(11,(int)(size*op.w/style.CalcSize(new GUIContent(op.label)).x)),op.style);
                    GUI.Label(r,op.label,style);
                }
                else if(op.kind==DrawKind.Icon){
                    Texture2D icon;
                    if(!iconCache.TryGetValue(op.label,out icon)){
                        icon=Resources.Load<Texture2D>("Icons/"+op.label);
                        iconCache[op.label]=icon;
                    }
                    if(icon!=null){GUI.color=Color.white;GUI.DrawTexture(r,icon,ScaleMode.ScaleToFit);}
                }
                else if(op.kind==DrawKind.QR){
                    GUI.color=Color.white;GUI.DrawTexture(r,tag);
                }
                else GUI.DrawTexture(r,op.kind==DrawKind.Plate?plate:Texture2D.whiteTexture);
            }
            if(pressed&&scanner&&dragging){
                GUI.color=Color.white;
                GUI.DrawTexture(new Rect(pointer.x-41,pointer.y-41,82,82),tag);
            }
            if(flow.Motion==Effect.Read&&!flow.P.quiet){
                GUI.color=RGB(0x5ffff0);
                GUI.DrawTexture(new Rect(1000,495+flow.Phase*88,512,3),Texture2D.whiteTexture);
            }
            GUI.matrix=before;GUI.color=prior;
        }
    }
}

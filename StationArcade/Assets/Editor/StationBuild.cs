using System;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using System.IO;

public static class StationBuild
{
    const string Scene="Assets/Scenes/Station.unity";
    [MenuItem("Station/Open workstation")]
    public static void OpenStation()
    {
        if(EditorSceneManager.SaveCurrentModifiedScenesIfUserWantsTo())
            EditorSceneManager.OpenScene(Scene);
    }
    [MenuItem("Station/Validate project")]
    public static void Validate()
    {
        var sceneAsset=AssetDatabase.LoadAssetAtPath<SceneAsset>(Scene);
        if(sceneAsset==null)throw new InvalidOperationException("Scene is missing.");
        var shader=Resources.Load<Shader>("Finish");
        if(shader==null||ShaderUtil.ShaderHasError(shader))
            throw new InvalidOperationException("Station finish shader failed to import.");
        for(int n=0;n<6;n++)if(Resources.Load<Texture2D>("sheet"+n)==null)
            throw new InvalidOperationException("Sheet "+n+" is missing.");
        var profile=StationArcade.Profile.Demo();
        var restored=JsonUtility.FromJson<StationArcade.Profile>(JsonUtility.ToJson(profile));
        var session=new StationArcade.Flow(restored);
        var face=new StationArcade.ConsoleFace();
        var room=new StationArcade.Workshop();
        for(int m=0;m<StationArcade.Flow.Steps.Length;m++)
        for(int s=0;s<StationArcade.Flow.Steps[m].Length;s++){
            session.Go(m,s);session.Tick(2);face.Compose(session);room.Draw(session);
            foreach(var part in face.Items)
                if(part.kind==StationArcade.DrawKind.Icon && Resources.Load<Texture2D>("Icons/"+part.label)==null)
                    throw new InvalidOperationException("Missing icon "+part.label);
            if(session.R==null||room.Parts.Count<100)
                throw new InvalidOperationException("Missing equipment or queue.");
        }
        Debug.Log("Station project checks passed.");
    }
    [MenuItem("Station/Build/macOS")]
    public static void Mac(){Build(BuildTarget.StandaloneOSX,"macOS/Station Arcade.app");}
    [MenuItem("Station/Build/Linux x64")]
    public static void Linux(){Build(BuildTarget.StandaloneLinux64,"Linux/StationArcade.x86_64");}
    [MenuItem("Station/Build/Web")]
    public static void Web(){Build(BuildTarget.WebGL,"Web");}
    static void Build(BuildTarget target,string output)
    {
        Validate();
        if(!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target),target))
            throw new InvalidOperationException("Install "+target+" Build Support in Unity Hub.");
        string path="Builds/"+output;
        Directory.CreateDirectory(Path.GetDirectoryName(path));
        var report=BuildPipeline.BuildPlayer(new BuildPlayerOptions{scenes=new[]{Scene},
            locationPathName=path,target=target,options=BuildOptions.None});
        if(report.summary.result!=BuildResult.Succeeded)
            throw new InvalidOperationException("Build failed. Check the Unity Editor log.");
        Debug.Log("Player built at "+Path.GetFullPath(path));
    }
}

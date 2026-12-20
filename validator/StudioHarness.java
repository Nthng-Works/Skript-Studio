package dev.nthngworks;
import org.bukkit.Bukkit;
import org.bukkit.plugin.java.JavaPlugin;
import ch.njol.skript.ScriptLoader;
import ch.njol.skript.log.LogHandler;
import ch.njol.skript.log.LogEntry;
import com.google.gson.Gson;
import java.io.File;
import java.util.*;
import java.util.logging.Level;

public final class StudioHarness extends JavaPlugin {
 public void onEnable(){Bukkit.getScheduler().runTaskLater(this,this::validate,20L);}
 private void validate(){
  List<Map<String,Object>> issues=Collections.synchronizedList(new ArrayList<>());
  for(String name:List.of("Skript","SkBee","skript-reflect")){
   if(new File("plugins/"+name+".jar").exists()&&!Bukkit.getPluginManager().isPluginEnabled(name))issues.add(Map.of("severity","error","line",0,"file","","message",name+" failed to enable in this test environment."));
  }
  LogHandler handler=new LogHandler(){public LogResult log(LogEntry entry){
   if(entry.level.intValue()>=Level.WARNING.intValue()&&issues.size()<250){
    Map<String,Object> issue=new LinkedHashMap<>();issue.put("severity",entry.level.intValue()>=Level.SEVERE.intValue()?"error":"warning");issue.put("message",entry.message);issue.put("line",entry.node==null?0:entry.node.getLine());issue.put("file",entry.node==null?"":new File(entry.node.getConfig().getFileName()).getName());issues.add(issue);
   }return LogResult.LOG;
  }};
  try{
   handler.start();
   ScriptLoader.loadScripts(new File("submitted"),handler).whenComplete((info,error)->{
    if(error!=null)issues.add(Map.of("severity","error","line",0,"file","","message","Parser failed: "+error.getClass().getSimpleName()));
    Map<String,Object> result=new LinkedHashMap<>();result.put("issues",issues);result.put("parsed",error==null);result.put("scripts",info==null?0:info.files);
    System.out.println("STUDIO_RESULT_JSON:"+new Gson().toJson(result));
    Bukkit.getScheduler().runTask(this,Bukkit::shutdown);
   });
  }catch(Throwable error){System.out.println("STUDIO_RESULT_JSON:"+new Gson().toJson(Map.of("parsed",false,"issues",List.of(Map.of("severity","error","line",0,"file","","message","Parser infrastructure failed: "+error.getClass().getSimpleName())))));Bukkit.shutdown();}
 }
}

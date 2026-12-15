/**
   Copyright (c) 2008-2026 Geode Systems LLC
   SPDX-License-Identifier: Apache-2.0
*/

package org.ramadda.repository.harvester;

import org.ramadda.repository.*;
import org.ramadda.repository.auth.*;
import org.ramadda.repository.metadata.*;
import org.ramadda.repository.output.*;
import org.ramadda.repository.type.*;
import org.ramadda.util.FileWrapper;
import org.ramadda.util.PatternHolder;
import org.ramadda.util.HtmlUtils;
import org.ramadda.util.IO;
import org.ramadda.util.Utils;

import org.ramadda.util.geo.GeoUtils;
import org.ramadda.util.geo.Place;
import org.ramadda.util.sql.SqlUtil;

import org.w3c.dom.*;

import ucar.unidata.util.Misc;
import ucar.unidata.util.TwoFacedObject;
import ucar.unidata.util.IOUtil;
import ucar.unidata.util.LogUtil;
import org.ramadda.util.MyXmlUtil;

import java.io.File;
import java.lang.reflect.*;
import java.net.*;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Enumeration;
import java.util.GregorianCalendar;
import java.util.HashSet;
import java.util.Hashtable;
import java.util.List;
import java.util.Properties;
import java.util.regex.*;

/**
 * A harvester that looks at the local server file system
 *
 */
@SuppressWarnings("unchecked")
public class PatternHarvester extends Harvester /*implements EntryInitializer*/ {
    public static final boolean debugHarvestFile = false;


    public static final String ATTR_TYPE = "type";
    public static final String ATTR_LASTGROUPTYPE = "lastgrouptype";    
    public static final String ATTR_DATEFORMAT = "dateformat";
    public static final String ATTR_IGNORE_ERRORS = "ignore_errors";
    public static final String ATTR_MAKE_FILE_ON_ERROR = "make_file_on_error";    
    public static final String ATTR_NOTREE = "notree";
    public static final String ATTR_TOPPATTERN = "toppattern";

    public static final String ATTR_FILEPATTERN = "filepattern";
    public static final String ATTR_NOTFILEPATTERN = "notfilepattern";
    public static final String ATTR_DIRPATTERN = "dirattern";
    public static final String ATTR_NOTDIRPATTERN = "notdirpattern";    

    public static final String ATTR_SKIPTIMECHECK = "skiptimecheck";    
    public static final String ATTR_SIZELIMIT = "sizelimit";
    public static final String ATTR_MAXLEVEL = "maxlevel";
    public static final String ATTR_MOVETOSTORAGE = "movetostorage";
    public static final String ATTR_DELETE_WHEN_FILE_SIZE_DIFFERS = "delete_when_file_size_differs";
    public static final String ATTR_PUSHGEO = "pushgeo";
    public static final String ATTR_UNIQUE = "unique";        
    private static final int FILE_CHANGED_TIME_THRESHOLD_MS = 30 * 1000;

    private static final String ARG_TMP_DIRECTORIES = "directories";
    private static final String ARG_TMP_DIRECTORYPATTERN="directory_pattern";


    private String dateFormat = "yyyyMMdd_HHmm";
    private List<SimpleDateFormat> sdf;
    private List<String> patternNames = new ArrayList<String>();
    private String topPatternString = "";
    private Pattern topPattern;
    private String lastGroupType = "";
    private boolean ignoreErrors = false;
    private boolean makeFileOnError = false;
    private String unique=EntryManager.UNIQUE_NAME;
    private boolean noTree = false;

    private String filePatternString = ".*";
    private List<PatternHolder> filePatterns;
    private String notfilePatternString = "";
    private List<PatternHolder> notfilePatterns;

    private String dirPatternString="";
    private List<PatternHolder> dirPatterns;
    private String notdirPatternString = "";
    private List<PatternHolder> notdirPatterns;    

    private boolean skipTimeCheck = false;
    private double sizeLimit = -1;
    private int maxLevel = -1;
    private boolean pushGeo = false;
    private boolean makeThumbnails = true;
    private boolean moveToStorage = false;
    private boolean deleteWhenFileSizeDiffers = false;
    private List<HarvesterFile> dirs;
    private HashSet<FileWrapper> dirMap = new HashSet<FileWrapper>();
    private HashSet seenFiles = new HashSet();
    private List<String[]> idList;
    private int entryCnt = 0;
    private int nonUniqueCnt = 0;    
    private int skipCnt = 0;
    private StringBuilder skipBuff=new StringBuilder();
    private StringBuilder skipDirBuff=new StringBuilder();    
    private int errorCnt = 0;    
    private int newEntryCnt = 0;
    private int totalAddedEntries = 0;    
    private long lastRunTime = 0;

    public PatternHarvester(Repository repository, String id)
	throws Exception {
        super(repository, id);
        if (groupTemplate.length() == 0) {
            groupTemplate = "${dirgroup}";
        }
    }

    public PatternHarvester(Repository repository, Element element)
	throws Exception {
        super(repository, element);
        if (groupTemplate.length() == 0) {
            groupTemplate = "${dirgroup}";
        }
        init();
    }

    private boolean haveProcessedFile(String f) {
        if (seenFiles.contains(f)) {
            return true;
        }

        return false;
    }

    @Override
    public String addToStartUrl(String url) {
	url = super.addToStartUrl(url);
	url = HU.url(url,ARG_TMP_DIRECTORIES,"",
		     ARG_TMP_DIRECTORYPATTERN,"");
	return url;
    }

    @Override
    public void applyApiStart(Request request) {
	super.applyApiStart(request);
	String tmp = request.getString(ARG_TMP_DIRECTORYPATTERN,null);
	if(Utils.stringDefined(tmp)) {
	    topPatternString = tmp;
	    topPattern = null;
	}

	tmp = request.getString(ARG_TMP_DIRECTORIES,null);
	if(Utils.stringDefined(tmp)) {
	    createRootDirs(tmp);
	}

    }    

    private void putProcessedFile(String f) {
        //Limit the size to 10000
        if (seenFiles.size() > 10000) {
            seenFiles = new HashSet();
        }
        seenFiles.add(f);
    }

    protected void init(Element element) throws Exception {
        super.init(element);

        moveToStorage = XU.getAttribute(element, ATTR_MOVETOSTORAGE, moveToStorage);
        deleteWhenFileSizeDiffers = XU.getAttribute(element, ATTR_DELETE_WHEN_FILE_SIZE_DIFFERS,
							 false);

        filePatternString = XU.getAttribute(element, ATTR_FILEPATTERN,	 filePatternString);
        notfilePatternString = XU.getAttribute(element,   ATTR_NOTFILEPATTERN, notfilePatternString);

        dirPatternString = XU.getAttribute(element, ATTR_DIRPATTERN,	 dirPatternString);
        notdirPatternString = XU.getAttribute(element,   ATTR_NOTDIRPATTERN, notdirPatternString);	


        unique = XU.getAttribute(element, ATTR_UNIQUE,unique);
        ignoreErrors = XU.getAttribute(element, ATTR_IGNORE_ERRORS,     ignoreErrors);
	makeFileOnError = XU.getAttribute(element,ATTR_MAKE_FILE_ON_ERROR,makeFileOnError);
        noTree = XU.getAttribute(element, ATTR_NOTREE, noTree);

        topPatternString = XU.getAttribute(element, ATTR_TOPPATTERN,
						topPatternString);
        lastGroupType = XU.getAttribute(element, ATTR_LASTGROUPTYPE,
					     lastGroupType);	


        skipTimeCheck = XU.getAttribute(element,
					     ATTR_SKIPTIMECHECK, skipTimeCheck);	
        sizeLimit = XU.getAttribute(element,
					 ATTR_SIZELIMIT, sizeLimit);
        pushGeo = XU.getAttribute(element,
					 ATTR_PUSHGEO, pushGeo);
        makeThumbnails = XU.getAttribute(element,
					 ATTR_MAKETHUMBNAILS, makeThumbnails);		
	maxLevel = XU.getAttribute(element,ATTR_MAXLEVEL, maxLevel);	

        topPattern     = null;
        filePatterns    = null;
        notfilePatterns = null;
        dirPatterns    = null;
        notdirPatterns = null;	

        sdf            = null;
        init();
        dateFormat = XU.getAttribute(element, ATTR_DATEFORMAT,
                                          dateFormat);
        sdf = null;

    }

    public String getDescription() {
        return "Server File System";
    }

    public void applyState(Element element) throws Exception {
        super.applyState(element);
        element.setAttribute(ATTR_FILEPATTERN, filePatternString);
        element.setAttribute(ATTR_NOTFILEPATTERN, notfilePatternString);

        element.setAttribute(ATTR_DIRPATTERN, dirPatternString);
        element.setAttribute(ATTR_NOTDIRPATTERN, notdirPatternString);	

        element.setAttribute(ATTR_TOPPATTERN, topPatternString);
        element.setAttribute(ATTR_LASTGROUPTYPE, lastGroupType);	
        element.setAttribute(ATTR_UNIQUE, unique);
        element.setAttribute(ATTR_IGNORE_ERRORS, "" + ignoreErrors);
        element.setAttribute(ATTR_MAKE_FILE_ON_ERROR, "" + makeFileOnError);	
        element.setAttribute(ATTR_NOTREE, "" + noTree);
        element.setAttribute(ATTR_SKIPTIMECHECK, skipTimeCheck+"");	
        element.setAttribute(ATTR_SIZELIMIT, sizeLimit+"");
        element.setAttribute(ATTR_PUSHGEO, pushGeo+"");
        element.setAttribute(ATTR_MAKETHUMBNAILS, makeThumbnails+"");		
        element.setAttribute(ATTR_MAXLEVEL, maxLevel+"");	
        element.setAttribute(ATTR_MOVETOSTORAGE, "" + moveToStorage);
	element.setAttribute(ATTR_DELETE_WHEN_FILE_SIZE_DIFFERS, "" + deleteWhenFileSizeDiffers);	

        element.setAttribute(ATTR_DATEFORMAT, dateFormat);

    }

    @Override
    public String getDefaultTypeHandler() throws Exception {
	return TypeHandler.TYPE_FINDMATCH;
    }

    public void applyEditForm(Request request) throws Exception {
        super.applyEditForm(request);

	putExtraAttribute(ARG_DOOCR,request.get(ARG_DOOCR,false));
	putExtraAttribute(ARG_DOOCR_CONDITIONAL,request.get(ARG_DOOCR_CONDITIONAL,false));	

        //Reset the seen files
        seenFiles   = new HashSet();

        lastRunTime = 0;

        filePatternString = request.getUnsafeString(ATTR_FILEPATTERN, filePatternString);
        filePatterns = null;
        notfilePatternString = request.getUnsafeString(ATTR_NOTFILEPATTERN,  notfilePatternString).trim();
        notfilePatterns = null;
        dirPatternString = request.getUnsafeString(ATTR_DIRPATTERN, dirPatternString);
        dirPatterns = null;
        notdirPatternString = request.getUnsafeString(ATTR_NOTDIRPATTERN,  notdirPatternString).trim();
        notdirPatterns = null;	


        topPatternString = request.getUnsafeString(ATTR_TOPPATTERN,  topPatternString);
        topPattern   = null;

        lastGroupType = request.getString(ATTR_LASTGROUPTYPE,  lastGroupType);
        unique = "";
	if(request.get("unique_name",false))
	    unique+="," +EntryManager.UNIQUE_NAME;
	if(request.get("unique_file",false))
	    unique+="," +EntryManager.UNIQUE_FILE;
	if(request.get("unique_global",false))
	    unique+="," +EntryManager.UNIQUE_GLOBAL;

        ignoreErrors = request.get(ATTR_IGNORE_ERRORS, false);
        makeFileOnError = request.get(ATTR_MAKE_FILE_ON_ERROR, false);	
        noTree       = request.get(ATTR_NOTREE, false);

        skipTimeCheck = request.get(ATTR_SKIPTIMECHECK,false);


        sizeLimit = request.get(ATTR_SIZELIMIT, sizeLimit);
	maxLevel = request.get(ATTR_MAXLEVEL, maxLevel);	
        pushGeo = request.get(ATTR_PUSHGEO, false);
        makeThumbnails = request.get(ATTR_MAKETHUMBNAILS, false);	

        sdf            = null;
        init();
        dateFormat = request.getUnsafeString(ATTR_DATEFORMAT, dateFormat);

        if (request.exists(ATTR_MOVETOSTORAGE)) {
            moveToStorage = request.get(ATTR_MOVETOSTORAGE, moveToStorage);
        } else {
            moveToStorage = false;
        }

        if (request.exists(ATTR_DELETE_WHEN_FILE_SIZE_DIFFERS)) {
            deleteWhenFileSizeDiffers = request.get(ATTR_DELETE_WHEN_FILE_SIZE_DIFFERS, deleteWhenFileSizeDiffers);
        } else {
            deleteWhenFileSizeDiffers = false;
        }

    }

    public void createEditForm(Request request, StringBuffer sb)
	throws Exception {

        super.createEditForm(request, sb);
        String            extraLabel     = "";
        String            fileFieldExtra = "";

        List<FileWrapper> rootDirs       = getRootDirs();
        for (FileWrapper rootDir : rootDirs) {
            if (!rootDir.exists() && !getStorageManager().isS3(rootDir.toString()) &&
		!rootDir.toString().startsWith("#")) {
                extraLabel = HU.br()
		    + HU.span(
			      msg("Directory does not exist"),
			      HU.cssClass(
					  CSS_CLASS_REQUIRED_LABEL));
                fileFieldExtra = HU.cssClass(CSS_CLASS_REQUIRED);

                break;
            } else if (!getStorageManager().isLocalFileOk(rootDir)
		       && !getStorageManager().isS3(rootDir.toString())) {
                String adminLink =
                    HU.href(getPageHandler().makeHtdocsUrl("/userguide/admin.html#filesystemaccess"),
			    msg("More information"), " target=_HELP");
                extraLabel =
                    HU.br()
                    + HU
		    .span(msg(
			      "You need to add this directory to the file system access list"), HU
			  .cssClass(CSS_CLASS_REQUIRED_LABEL)) + HU.space(2) + adminLink;
                fileFieldExtra = HU.cssClass(CSS_CLASS_REQUIRED);

                break;
            }
        }

        if (rootDirs.size() == 0) {
            extraLabel = HU.br()
		+ HU.span(
			  msg("Required"),
			  HU.cssClass(CSS_CLASS_REQUIRED_LABEL));
            fileFieldExtra = HU.cssClass(CSS_CLASS_REQUIRED);

        }

	StringBuilder errorSB = new StringBuilder();
	errorSB.append(HU.formTable());
        formHelp(errorSB,"Should the harvest be continued when there are any errors harvesting a file",null);

        HU.formEntry(errorSB,"",
		     HU.labeledCheckbox(ATTR_IGNORE_ERRORS,   "true",
					ignoreErrors,"Ignore errors") + HU.space(2) +
		     HU.labeledCheckbox(ATTR_MAKE_FILE_ON_ERROR, "true",
					makeFileOnError,"Make file entry on error"));
	errorSB.append(HU.formTableClose());

	HU.formEntry(sb,"",
		     HU.makeShowHideBlock("Error handling",
					  errorSB.toString(),false));
	

        sb.append(HU.colspan(formHeader("Look for files"), 2));

        StringBuffer inputText = new StringBuffer();
        for (FileWrapper rootDir : rootDirs) {
            String path = rootDir.toString();
            path = path.replace("\\", "/");
            inputText.append(path);
            inputText.append("\n");
        }

        sb.append(
		  HU.formEntry(
			       msgLabel("Under directories"),
			       HU.textArea(
					   ATTR_ROOTDIR, inputText.toString(), 5, 60,
					   fileFieldExtra.toString()) + extraLabel));

	formHelp(sb,"Only harvest the top-level directories that match this name. Note: this can be a pattern of the form (name1|name2|...)","#heading-top_directory_pattern");
        sb.append(HU.formEntry(msgLabel("Top directory name"),
			       HU.input(ATTR_TOPPATTERN,
					topPatternString,
					HU.SIZE_60)));


	String patternHelp = "<br>" +
	    "<table style='margin-left:1em;' width=100%><tr><td><span class=ramadda-hoverable title='regexp: (?i)'>No case: %NOCASE%</span></td>"+
	    "<td><span class=ramadda-hoverable title='regexp: ^.'>Root dir:%ROOT%</span></td></tr>" +
	    "<tr><td><span class=ramadda-hoverable title='regexp: .*'>Match all: %ALL%</span></td><td><span class=ramadda-hoverable title='regexp: [^/]+$'>Match on any file: %FILES%</span></td></tr>" +
	    "<tr><td><span class=ramadda-hoverable title='regexp: (?:[^/]+/)*'>Match any number of directories: %DIRS%</span></td></td>" +
	    "<tr><td>prefix:<i>prefix for all patterns</i></td><td># <i>comment</i></td></tr></table>";
	int rows = 3;
	int cols = 80;

	formHelp(sb,"Only harvest the directories that match one or more of these patterns.",null);
	if(stringDefined(dirPatternString)) {
	    rows  = Math.min(20,Math.max(rows,Utils.split(dirPatternString,"\n").size()));
	}
        sb.append(HU.formEntryTop(msgLabel("Directory patterns"),
				  HU.textArea(ATTR_DIRPATTERN,
					      dirPatternString,
					      rows,cols)));

	rows = 3;
	if(stringDefined(notdirPatternString)) {
	    rows  = Math.min(20,Math.max(rows,Utils.split(notdirPatternString,"\n").size()));
	}
        formHelp(sb,"Skip any directories that match any of these patterns.",null); 
        sb.append(HU.formEntryTop(msgLabel("Exclude directories that match"),
				  HU.textArea(ATTR_NOTDIRPATTERN,
					      notdirPatternString,
					      rows,cols)));



	formHelp(sb,"Only harvest the descendent files that match one or more of these patterns."+ patternHelp,"#heading-file_patterns");
	if(stringDefined(filePatternString)) {
	    rows  = Math.min(20,Math.max(rows,Utils.split(filePatternString,"\n").size()));
	}
        sb.append(HU.formEntryTop(msgLabel("File patterns"),
				  HU.textArea(ATTR_FILEPATTERN,
					      filePatternString,
					      rows,cols)));

	rows = 3;
	if(stringDefined(notfilePatternString)) {
	    rows  = Math.min(20,Math.max(rows,Utils.split(notfilePatternString,"\n").size()));
	}
        formHelp(sb,"Skip any file that matches any of these patterns." + patternHelp,"#heading-exclude_files_that_match");
        sb.append(HU.formEntryTop(msgLabel("Exclude files that match"),
				  HU.textArea(ATTR_NOTFILEPATTERN,
					      notfilePatternString,
					      rows,cols)));
        formHelp(sb,"Don't check file change time.","#heading-skip_file_time_check");
        sb.append(HU.formEntryTop("",
				  HU.labeledCheckbox(ATTR_SKIPTIMECHECK,
						     "true",skipTimeCheck,"Skip file time check")));

        sb.append(HU.formEntry(msgLabel("Size limit"),
			       HU.input(ATTR_SIZELIMIT,
					sizeLimit+"",
					HU.SIZE_5) +" (MB)"));
        formHelp(sb,"How far down the directory hierarchy does the harvester go",null);
        sb.append(HU.formEntry(msgLabel("Max level"),
			       HU.hbox(HU.input(ATTR_MAXLEVEL,  maxLevel+"", HU.SIZE_5),
				       "-1 -&gt; no limit<br>0 -&gt; just files under the main directories<br>1 -&gt; files under sub-directories<br>etc.")));

	String uniqueWidgets="";
	List<String> uniques = Utils.split(unique,",",true,true);
	uniqueWidgets+=HU.labeledCheckbox("unique_name","true",
					  uniques.contains(EntryManager.UNIQUE_NAME),"By entry name")+"&nbsp;&nbsp;";
	uniqueWidgets+=HU.labeledCheckbox("unique_file","true",
					  uniques.contains(EntryManager.UNIQUE_FILE),"By entry file")+"&nbsp;&nbsp;";	
	uniqueWidgets+=HU.labeledCheckbox("unique_global","true",
					  uniques.contains(EntryManager.UNIQUE_GLOBAL),"Global - check entire repository")+"&nbsp;&nbsp;";
        formHelp(sb,"Check for uniqueness by name or by the file. If global is checked than the entire repository is checked",null);

        sb.append(HU.formEntry(msgLabel("Uniqueness"),
			       uniqueWidgets));

	
        sb.append(HU.colspan(formHeader("Then create an entry with"),2));
        addBaseGroupSelect(ATTR_BASEGROUP, sb);
	String folderHelp =
                    HU.href(getPageHandler().makeHtdocsUrl("/userguide/harvesters.html#entry"),
			    msg("Help"), " target=_HELP");

        sb.append(HU.formEntry(msgLabel("Folder template"),
			       HU.input(ATTR_GROUPTEMPLATE,
					groupTemplate, HU.SIZE_60) +HU.space(2) + folderHelp));

	formHelp(sb,"Patterns to match on directories to define entry type.","#heading-type_patterns");
	getEntryManager().makeTypePatternsInput(request, "Folder type patterns",ATTR_FOLDERPATTERNS,sb,folderPatterns);


	formHelp(sb,"The entry type for the entries that hold the files. e.g., Photo Album",null);
        sb.append(HU.formEntry(msgLabel("Last folder type"),
			       getRepository().makeTypeSelect(Utils.makeListFromValues(new TwoFacedObject("Default","")),
							      request, ATTR_LASTGROUPTYPE,HU.style("max-width:200px;"),false, lastGroupType,
							      false, null,true)));

	formHelp(sb,"Don't make entry hierarchy from directory tree",null);
        sb.append(
		  HU.formEntry(
			       "",
			       HU.labeledCheckbox(ATTR_NOTREE, "true", noTree,
						  "No folders")));

	formHelp(sb,"Template to use for entry name.","#heading-name_template");

        sb.append(HU.formEntry(msgLabel("Name template"),
			       HU.input(ATTR_NAMETEMPLATE,
					nameTemplate, HU.SIZE_60)));
        sb.append(HU.formEntry(msgLabel("Description template"),
			       HU.input(ATTR_DESCTEMPLATE,
					descTemplate, HU.SIZE_60)));

	formHelp(sb,"Entry type",null);
        sb.append(HU.formEntry(msgLabel("Default entry type"),
			       makeEntryTypeSelector(request,
						     getTypeHandler())));

	formHelp(sb,"Patterns to match on files to define entry type.","#heading-type_patterns");
	getEntryManager().makeTypePatternsInput(request, "Entry type patterns",ATTR_TYPEPATTERNS,sb,typePatterns);




	List<String> mtds = new ArrayList<String>();
	mtds.add(HU.labeledCheckbox(ATTR_ADDMETADATA, "true",getAddMetadata(),"Add full"));
	mtds.add(HU.labeledCheckbox(ATTR_ADDSHORTMETADATA, "true", getAddShortMetadata(), "Just spatial/temporal"));
	mtds.add(HU.labeledCheckbox(ATTR_MAKETHUMBNAILS, "true", makeThumbnails, "Make thumbnails"));
	mtds.add(HU.labeledCheckbox(ATTR_PUSHGEO, "true", pushGeo, "Set geo from parent"));

	List<String> images = new ArrayList<String>();
	images.add(HU.labeledCheckbox(ARG_DOOCR, "true",
				      getExtraAttribute(ARG_DOOCR,false),"Extract text from images"));
	images.add(HU.labeledCheckbox(ARG_DOOCR_CONDITIONAL, "true",
				      getExtraAttribute(ARG_DOOCR_CONDITIONAL,false),
				      "Don't do OCR if there is any text in the document"));	    

        sb.append(HU.colspan(formHeader("Etcetera"),2));

        sb.append(HU.formEntry(msgLabel("Date format"),
			       HU.input(ATTR_DATEFORMAT,
					dateFormat, HU.SIZE_60)));

	formHelp(sb,"Note: This will move the files from their current location to RAMADDA's storage directory",null);
        sb.append(HU.formEntry("",
			       HU.labeledCheckbox(ATTR_MOVETOSTORAGE,
					   "true",
						  moveToStorage,"Move file to storage")));

	formHelp(sb,"Note: If the file has already been harvested but has since changed it's size then delete the existing entry and re-harvest",null);
        sb.append(HU.formEntry("",
			       HU.labeledCheckbox(ATTR_DELETE_WHEN_FILE_SIZE_DIFFERS,
						  "true",
						  deleteWhenFileSizeDiffers,"Delete matching entry and re-add when file size differs")));

	



	formHelp(sb,"File processing",null);
	HU.formEntry(sb, msgLabel("Metadata"),  Utils.join(mtds, HU.space(4)));
	HU.formEntry(sb, msgLabel("Images"),  Utils.join(images, HU.space(4)));	

	addAliasesEditForm(request, sb);

        sb.append(HU.formEntry(msgLabel("Owner"),
			       HU.input(ATTR_USER,
					(getUserName() != null)
					? getUserName().trim()
					: "", HU.SIZE_30)));

    }

    public String makeEntryTypeSelector(Request request,
                                        TypeHandler typeHandler)
	throws Exception {
        return getPageHandler().makeFileTypeSelector(request, typeHandler, false);
    }


    private List<SimpleDateFormat> getSDF() {
        if (sdf == null) {
            sdf = new ArrayList<SimpleDateFormat>();
            if ((dateFormat != null) && (dateFormat.length() > 0)) {
                for (String tok :
			 (List<String>) Utils.split(dateFormat, ",", true,
						    true)) {
                    sdf.add(new SimpleDateFormat(tok));
                }
            } else {
                sdf.add(new SimpleDateFormat("yyyyMMdd_HHmm"));
            }
            for (SimpleDateFormat format : sdf) {
                format.setTimeZone(RepositoryUtil.TIMEZONE_DEFAULT);
            }
        }

        return sdf;

    }

    private String convertPattern(String pattern) {
	pattern = pattern.replace("<ALL>",".*");
	pattern = pattern.replace("<NOCASE>","(?i)");	
	pattern = pattern.replace("<TOP>","^");
	pattern = pattern.replace("<ROOT>","^");		
	pattern = pattern.replace("<FILES>","[^/]+$");	
	pattern = pattern.replace("<DIRS>","(?:[^/]+/)*");
	pattern = pattern.replace("%ALL%",".*");
	pattern = pattern.replace("%NOCASE%","(?i)");	
	pattern = pattern.replace("%TOP%","^");
	pattern = pattern.replace("%ROOT%","^");		
	pattern = pattern.replace("%FILES%","[^/]+$");	
	pattern = pattern.replace("%DIRS%","(?:[^/]+/)*");
	return pattern;
    }

    private void init() {
	if(topPattern==null) {
	    if (stringDefined(topPatternString)) {
		//This needs to be the name of a directory or (name1|name2|...)
		topPattern = Pattern.compile("^" + topPatternString+"$");
	    }
        }



        if (stringDefined(notfilePatternString)) {
	    notfilePatterns = PatternHolder.parseLines(convertPattern(notfilePatternString));
        }

        if (stringDefined(notdirPatternString)) {
	    notdirPatterns = PatternHolder.parseLines(convertPattern(notdirPatternString));
        }
        if (stringDefined(dirPatternString)) {
	    dirPatterns = PatternHolder.parseLines(convertPattern(dirPatternString));
        }		


        if ((filePatterns == null) && stringDefined(filePatternString)) {
            patternNames = new ArrayList<String>();
	    String pattern = Utils.extractPatternNames(filePatternString,
						       patternNames);
            filePatterns = PatternHolder.parseLines(convertPattern(pattern));
        }
    }

    public String getExtraInfo() throws Exception {
        String dirMsg = "";
        if (dirs != null) {
            if (dirs.size() == 0) {
                dirMsg = "No directories found<br>";
            } else {
                List<HarvesterFile> dirsToUse = dirs;
                dirMsg = dirsToUse.size() + " directories";
                String suffix = "";
                if (dirsToUse.size() > 50) {
                    ArrayList<HarvesterFile> subset =
                        new ArrayList<HarvesterFile>();
                    while (subset.size() < 50) {
                        subset.add(dirsToUse.get(subset.size()));
                    }
                    dirsToUse = subset;
                    suffix = "<b>... and " + (dirs.size() - 50) + " more</b>";
                }
                StringBuffer dirBlock = new StringBuffer();
                dirBlock.append(HU.insetDiv(Utils.wrap(dirsToUse,"<div>","</div>"), 0, 20, 0, 0));
                dirBlock.append(suffix);
                dirMsg = HU.makeShowHideBlock(dirMsg,
					      dirBlock.toString(), false);
            }
        }

	List<String> entryMsg = new ArrayList<String>();
	String msg = "";
        if (entryCnt > 0) {
            long   dt      = ((getActive()
                               ? System.currentTimeMillis()
                               : endTime) - startTime) / 1000;
            String timeMsg = "";

            if (dt < 60) {
                timeMsg = dt + " seconds ";
            } else {
                double ePerM = (entryCnt / ((double) dt / 60.0));
                ePerM = (int) ePerM;
                timeMsg = ((int) (100 * dt / 60.0)) / 100.0 + " minutes "
		    + ePerM + " entries/minute";
            }
	    msg +=  "Found " + entryCnt + Utils.plural(entryCnt," potential file") + ".";
	    msg += " " + newEntryCnt + Utils.plural(newEntryCnt," new file")+".";
	    if(nonUniqueCnt>0) {
		msg += " " + nonUniqueCnt+" " + Utils.plural(nonUniqueCnt," file") +" already added.";
	    }
	}
	if(errorCnt>0) {
	    msg+="<br>There were " + errorCnt +" errors";
	}	

	if(skipDirBuff.length()>0) {
	    msg+= HU.div(HU.makeShowHideBlock("Directories skipped",
					      "<pre class=error-list>" + skipDirBuff + "</pre>",false));

	}



	if(skipCnt>0) {
	    //	    msg+=" " + skipCnt+" " + Utils.plural(skipCnt,"file")+" skipped.";
	    msg+= HU.div(HU.makeShowHideBlock(skipCnt+" " + Utils.plural(skipCnt,"file")+" skipped.",
					      "<pre class=error-list>" + skipBuff + "</pre>",false));

	}


	if(msg.length()>0) {
            entryMsg.add(msg);
	}

	if(totalAddedEntries>0) {
	    entryMsg.add("Created " + totalAddedEntries +(totalAddedEntries==1?" new entry":" new entries"));
	}
	entryMsg.addAll(otherMsgs);

        List<FileWrapper> rootDirs = getRootDirs();

	String cs = "";
	if(getActive()) {
	    cs = currentStatus;
	    if(cs.length()>0) {
		cs = HU.b("Current status:") + HU.div(cs,HU.style("margin-left:10px;"));
	    }
	} else {
	    if(dirMsg.length()>0 && nonUniqueCnt == 0 && entryCnt==0 && status.length()==0 && entryMsg.size()==0) {
		cs = "No new files found";
	    }
	}

        return "Directory:" + Utils.join( rootDirs,"<br>") + "<br>"
	    + dirMsg + Utils.join(entryMsg,"<br>") + HU.div(status.toString()) + cs;
    }

    private void removeDir(HarvesterFile dir) {
        dirs.remove(dir);
        dirMap.remove(dir.getFile());
    }

    private HarvesterFile addDir(FileWrapper dir, FileWrapper rootDir) {
        HarvesterFile fileInfo = new HarvesterFile(dir, rootDir, true);
        dirs.add(fileInfo);
        dirMap.add(dir);
        return fileInfo;
    }

    private boolean hasDir(FileWrapper dir) {
        return dirMap.contains(dir);
    }

    @Override
    protected void runInner(int timestamp) throws Exception {
        logHarvesterInfo("******************* Starting ****************");
        if ( !canContinueRunning(timestamp)) {
            logHarvesterInfo("stopping in runInner");
            return;
        }

	skipCnt  = 0;
	skipBuff=new StringBuilder();
	skipDirBuff=new StringBuilder();	
	errorCnt = 0;
        entryCnt    = 0;
	nonUniqueCnt  = 0;
        newEntryCnt = 0;
	totalAddedEntries=0;
	otherMsgs = new ArrayList<String>();
	dirMap = new HashSet<FileWrapper>();
        status = new StringBuffer("Looking for initial directory listing");
        long tt1 = System.currentTimeMillis();
        dirs = new ArrayList<HarvesterFile>();

        //Call init so we get the filePattern, etc.
        init();

        Hashtable<String, Entry> entriesMap = new Hashtable<String, Entry>();
        Entry  baseGroup = getBaseGroup();
	if(baseGroup!=null) entriesMap.put("*",baseGroup);

        List<FileWrapper>        rootDirs   = getRootDirs();
        for (FileWrapper rootDir : rootDirs) {
            logHarvesterInfo("Looking for initial directory listing:"
                             + rootDir);
            if ( !rootDir.exists()) {
                logHarvesterInfo("Root directory does not exist:" + rootDir);
            }
            dirs.add(new HarvesterFile(rootDir, rootDir, true));
            dirs.addAll(collectDirs(rootDir, topPattern, timestamp));
            if ( !canContinueRunning(timestamp)) {
                return;
            }
        }

        logHarvesterInfo("Found " + dirs.size()
                         + " directories under top-level dir");

        long tt2 = System.currentTimeMillis();
        status = new StringBuffer("");
        //        System.err.println("took:" + (tt2 - tt1) + " to find initial dirs:"
        //                           + dirs.size());

        for (HarvesterFile dir : dirs) {
            dirMap.add(dir.getFile());
        }

        int cnt = 0;

        while (canContinueRunning(timestamp)) {
            long t1 = System.currentTimeMillis();
            logHarvesterInfo("Start scanning");
            printTab = "\t";
	    resetStatus();
            harvestEntries((cnt == 0), timestamp, entriesMap);
            printTab = "";
            logHarvesterInfo("Done scanning");
            lastRunTime = System.currentTimeMillis();
            long t2 = System.currentTimeMillis();
            cnt++;
            //            System.err.println("found:" + entries.size() + " files in:"
            //                               + (t2 - t1) + "ms");
            if ( !getMonitor()) {
                logHarvesterInfo("Ran one time only. Exiting loop");
                break;
            }

            status.append("Done. Sleeping until: "); 
            logHarvesterInfo("Sleeping for " + getSleepMinutes()
                             + " minutes");
            doPause();
            status = new StringBuffer();
        }
	if(newEntryCnt>0) {
	    getEntryManager().clearCache();
	}
        logHarvesterInfo("***********  Done running **************");
    }

    public List<HarvesterFile> collectDirs(final FileWrapper rootDir,
                                           final Pattern topDirPattern,
                                           final int timestamp)
	throws Exception {
	//	System.err.println("collectDirs:" + rootDir+" top pattern:"  + topDirPattern);
	final PatternHarvester thisHarvester = this;
        final List<HarvesterFile> dirs       = new ArrayList();
	final boolean hasLevel = thisHarvester.maxLevel>=0;
	//	System.err.println("ViewFile max level:" +thisHarvester.maxLevel);
        FileWrapper.FileViewer    fileViewer = new FileWrapper.FileViewer() {
		@Override
		public int viewFile(int level, FileWrapper f,FileWrapper[] siblings) throws Exception {
		    if (!f.isDirectory()) {
			return DO_CONTINUE;
		    }			

		    if(!okToRecurse(f)) {
			return DO_DONTRECURSE;
		    }

		    if (Utils.listNotEmpty(dirPatterns)) {
			if(!PatternHolder.checkPatterns(dirPatterns,f.toString())) {
			    skipDirBuff.append("dir not in include list:" + f+"\n");
			    return DO_DONTRECURSE;
			}
		    }

		    if (Utils.listNotEmpty(notdirPatterns)) {
			if(PatternHolder.checkPatterns(notdirPatterns,f.toString())) {
			    skipDirBuff.append("dir is in exclude list:" + f+"\n");
			    return DO_DONTRECURSE;
			}
		    }

		    //		    System.err.println("\tlevel:" + level +" file:" + f);

		    if(hasLevel && level>=thisHarvester.maxLevel)   {
			return DO_DONTRECURSE;
		    }
		    if ( !canContinueRunning(timestamp)) {
			return DO_STOP;
		    }

		    if (f.getName().startsWith(".")) {
			return DO_DONTRECURSE;
		    }
		    if ( !okToRecurse(f)) {
			return DO_DONTRECURSE;
		    }
		    dirs.add(new HarvesterFile(f, rootDir, true));
		    status = new StringBuffer(
					      "Looking for initial directory listing<br>Found:"
					      + dirs.size() + " directories");
		    for(int i=dirs.size()-10;i<dirs.size();i++) {
			if(i<0) continue;
			status.append("<br>" + dirs.get(i));
		    }
		    if (dirs.size() > 100) {
			logHarvesterInfo("Collected " + dirs.size()
					 + " dirs");
		    }
		    return DO_CONTINUE;
		}
	    };
        FileWrapper.walkDirectory(rootDir, fileViewer);
	//	System.err.println("DIRS:" + dirs);
        return dirs;
    }

    public boolean okToRecurse(FileWrapper f) throws Exception {
        if (topPattern != null) {
            List<FileWrapper> rootDirs   = getRootDirs();
            FileWrapper       parentFile = f.getParentFile();
            for (FileWrapper rootDir : rootDirs) {
                if (parentFile.equals(rootDir)) {
                    Matcher matcher = topPattern.matcher(f.getName());
                    if ( !matcher.find()) {
                        //                        System.err.println("No match:" + f);
                        return false;
                    } else {
                        //                        System.err.println("Match:" + f);
                    }
                } else {
                    //                    System.err.println("Not parent:" + parentFile + " " + rootDir);
                }
            }
        }

        return HarvesterFile.okToRecurse(f, this);
    }

    @Override
    protected Request getRequest() throws Exception {
	Request request = super.getRequest();
	request.put(ARG_DOOCR, getExtraAttribute(ARG_DOOCR,false));
	request.put(ARG_DOOCR_CONDITIONAL, getExtraAttribute(ARG_DOOCR_CONDITIONAL,false));	
	return request;
    }

    private void harvestEntries(boolean firstTime, int timestamp,
                                Hashtable<String, Entry> entriesMap)
	throws Exception {

        long t1 = System.currentTimeMillis();
        //Initialize the list of entry ids for post-processing
        idList = new ArrayList<String[]>();

        List<Entry>         needToAdd = new ArrayList<Entry>();
        List<Entry>         allEntries = new ArrayList<Entry>();
        List<HarvesterFile> tmpDirs   = new ArrayList<HarvesterFile>(dirs);
        entryCnt    = 0;
	skipCnt = 0;
	skipBuff=new StringBuilder();
	errorCnt=0;
	nonUniqueCnt = 0;
        newEntryCnt = 0;
	totalAddedEntries = 0;

        boolean checkIfDirHasChanged = true;

        //For now lets always look at each dir even if it hasn't changed
        //It seems as though sometimes files come in or have been changed
        //and we skip them then we miss them the next time through
        checkIfDirHasChanged = true;

        boolean replaceIfFileChanged = true;
        boolean replaceInPlace       = true;

        Request request              = getRequest();
        //Iterate by size because we can add new dirs to the list
	boolean anyChanged = false;
        for (int fileIdx = 0; fileIdx < tmpDirs.size(); fileIdx++) {
            printTab = "\t";
            HarvesterFile dirInfo = tmpDirs.get(fileIdx);

            if (!dirInfo.exists()) {
                logHarvesterInfo("Directory:" + dirInfo.getFile()   + " * does not exist *");
                removeDir(dirInfo);
                continue;
            }
            boolean directoryChanged = dirInfo.hasChanged();
            if (checkIfDirHasChanged && !firstTime && !directoryChanged) {
		logHarvesterInfo("Directory:"  + dirInfo.getFile() +" has not changed");
                continue;
            }

	    anyChanged = true;
            FileWrapper[] files = dirInfo.getFile().doListFiles();
            dirInfo.clearAddedFiles();
            if ((files == null) || (files.length == 0)) {
                logHarvesterInfo("Directory:" + dirInfo.getFile() + " * no files *");
                continue;
            }
	    //	    System.err.println("dir:"+ dirInfo);

            logHarvesterInfo("Directory:" + dirInfo.getFile() + "  found " + files.length + " files");
            printTab = "\t\t";
            files    = FileWrapper.sortFilesOnName(files);
            for (FileWrapper fileWrapper : files) {
		HarvesterFile theFile = new HarvesterFile(fileWrapper,dirInfo.getRootDir());
		//		System.err.println("FILE:" +theFile.getName() +" level:" + theFile.getLevel());
		if(maxLevel>0 && theFile.getLevel()>this.maxLevel)   {
		    //		    System.err.println("TOO DEEP:" + f.getName());
		    //		    continue;
		}

                if (theFile.isDirectory()) {
		    continue;
		    /*

                    //If this is a directory then check if we already have it 
                    //in the list. If not then add it to the main list and the local list
                    if ( !hasDir(theFile)) {
                        if (this.okToRecurse(theFile)) {
                            logHarvesterInfo("New directory:" + theFile);
                            tmpDirs.add(addDir(theFile, dirInfo.getRootDir()));
                        }
                    }
                    continue;
		    */
                }
		//		System.err.println("\tfile:" + theFile);

		//Check if it matches the pattern, etc
		if(!isFileOk(theFile)) {
		    //		    System.err.println("SKIP:" + theFile);
		    skipCnt++;
		    continue;
		}

		//Check if it has changed recently
                long fileTime = theFile.lastModified();
                //time diff threshold = 1 minute
                long now = new Date().getTime();
                if (!skipTimeCheck && (now - fileTime) < FILE_CHANGED_TIME_THRESHOLD_MS) {
		    skipCnt++;
		    int diff = (int)((now-fileTime)/1000.0);
		    String message = "Skipping recently modified file: " + theFile
			+ " date:" + new Date(fileTime);
		    String htmlMessage=message+" ready in " + (FILE_CHANGED_TIME_THRESHOLD_MS/1000-diff)  +" seconds";
		    otherMsgs.add(htmlMessage);
                    logHarvesterInfo(message);
                    //Reset the state that gets set and checked in hasChanged so we can return to this dir
                    dirInfo.reset();
                    continue;
                }

                Entry entry = null;
                try {
		    entry = processFile(dirInfo, theFile.getFile(), entriesMap);
                } catch (Exception exc) {
		    String msg = ignoreErrors?"Ignoring error processing file:" + theFile:"Error processing file:" +theFile;
		    appendError(msg);
                    logHarvesterError(msg, exc);
                    if ( !ignoreErrors) {
                        throw (Exception) LogUtil.getInnerException(exc);
                    }
                    appendError(getStack(exc));
                    continue;
                }
                if (entry == null) {
		    if(debugHarvestFile) {
			System.err.println("No entry created for file: " + theFile);
		    }
		    //                    logHarvesterInfo("No entry created for file: " + theFile);
                    continue;
                }

                entryCnt++;
		//		System.err.println(entryCnt +" " + theFile);
                if (getTestMode()) {
                    if (entryCnt >= getTestCount()) {
                        return;
                    }

                    continue;
                }
                List<Entry> nonUnique = new ArrayList<Entry>();
                List<Entry> uniqueEntries =
                    getEntryManager().getUniqueEntries(new Utils.TypedList<Entry>(entry), nonUnique,
						       unique);

		/*
		if(uniqueEntries.size()>0) 
		    System.err.println("* is unique: " + entry);
		else
		    System.err.println("not unique: " + entry);
		*/

		nonUniqueCnt+= nonUnique.size();
                for (Entry found : nonUnique) {
                    String existingId = (String) found.getTransientProperty(
									    "existingEntryId");
                    if (replaceIfFileChanged && (existingId != null)) {
                        Entry existing = getEntryManager().getEntry(request,
								    existingId);
                        if (existing != null) {
                            //                      System.err.println("existing:" + existing.getResource() +" " + existing.getResource().getFileSizeRaw() +" found:" +  found.getResource().getFileSizeRaw());

			    if (deleteWhenFileSizeDiffers &&
				existing.getResource().getFileSizeRaw()
				!= found.getResource().getFileSizeRaw()) {
                                uniqueEntries.add(found);
                                getEntryManager().deleteEntry(request,
							      existing);
                                logHarvesterInfo("File sizes are different. replacing entry:" + existing);
                                if (replaceInPlace) {
                                    found.setId(existing.getId());
                                }
                                continue;
                            }
                        } else {
                            logHarvesterInfo("Entry already exists:"
                                             + found.getResource());
                        }
                    }
                }
                newEntryCnt += uniqueEntries.size();
                needToAdd.addAll(uniqueEntries);
                for (Entry newEntry : uniqueEntries) {
                   logHarvesterInfo("creating new entry:" + newEntry.getResource());
                    dirInfo.addFile(newEntry.getResource().getPath());
                }
                if (needToAdd.size() > 999) {
                    addEntries(needToAdd, timestamp, entriesMap);
		    allEntries.addAll(needToAdd);
                    needToAdd = new ArrayList<Entry>();
                }
            }
            if ( !canContinueRunning(timestamp)) {
                logHarvesterInfo("stopping harvest");

                return;
            }
	}

	if(!anyChanged) {
	    status.append("No directories changed<br>");
	}

        if (needToAdd.size() > 0) {
	    allEntries.addAll(needToAdd);
            addEntries(needToAdd, timestamp, entriesMap);
        }

	for(Entry entry: allEntries) {
	    entry.getTypeHandler().harvestComplete(request, entry);
	}
	allEntries=null;
	getEntryManager().parentageChanged(getBaseGroup(),true);
        if ( !canContinueRunning(timestamp)) {
            return;
        }

        currentStatus = "Done processing.";
	if(idList.size()>0) {
	    currentStatus+=" Calling convertIdsFromImport on " + idList.size()+" new entries";
	}
        for (String[] tuple : idList) {
            String newId    = tuple[0];
            Entry  newEntry = getEntryManager().getEntry(request, newId);
            if (newEntry == null) {
                continue;
            }
            if (newEntry.getTypeHandler().convertIdsFromImport(request,
							       newEntry,
							       idList)) {
                getEntryManager().updateEntry(getRequest(), newEntry);
            }
        }
        idList = null;

    }

    private void addEntries(List<Entry> entries, int timestamp,
                            Hashtable<String, Entry> entriesMap)
	throws Exception {
        if (getTestMode() || (entries.size() == 0)) {
            return;
        }
        List<Entry> entriesToAdd = new ArrayList<Entry>();
        status = new StringBuffer();
        status.append("Initializing " + entries.size() + " new "
                      + ((entries.size() > 1)
                         ? "entries"
                         : "entry") + "<br>");
        int     cnt     = 0;
        Request request = getRequest();
        for (Entry newEntry : entries) {
            currentStatus = "Initialized " + cnt + " of " + entries.size()+ " entries" +
		"<br>Initializing entry: " + newEntry.getName() +
		"<br>File: " + newEntry.getFile();
            String originalId =
                (String) newEntry.getProperty(ATTR_ORIGINALID);
            if ( !canContinueRunning(timestamp)) {
                return;
            }
            try {
                newEntry.getTypeHandler().initializeEntryFromHarvester(
								       request, newEntry, true);
            } catch (Throwable exc) {
		if(makeFileOnError) {
		    try {
			List<String>lines = Utils.split(exc.getMessage(),"\n",true,true);
			lines.replaceAll(s -> "\t" + s);
			String message = makeToggle("Details",Utils.join(lines,"\n").trim());		    
			errorCnt++;
			String msg =  "*** Error occurred, creating file entry instead:"+
			    HU.href(getEntryManager().getEntryURL(request, newEntry),
				    newEntry.getName()) +
			    "\nFile:"    + newEntry.getResource().getPath() +
			    "\n" + message;
			logHarvesterError(msg,exc);
			appendError(getStack(exc,false));
			TypeHandler oldTypeHandler =newEntry.getTypeHandler();
			newEntry.setTypeHandler(getRepository().getFileTypeHandler());
			newEntry.getTypeHandler().initializeEntryFromHarvester(
									       request, newEntry, true);
			newEntry.setValue("filetype","Harvest: " + getName()+ " - " + oldTypeHandler.getLabel());
			exc = null;
		    } catch (Throwable exc2) {
		    }
		}

		if(exc!=null) {
		    List<String>lines = Utils.split(exc.getMessage(),"\n",true,true);
		    lines.replaceAll(s -> "\t" + s);
		    String message = makeToggle("Details",Utils.join(lines,"\n").trim());		    
		    errorCnt++;
		    String msg =(ignoreErrors?"*** Ignoring error ":"*** Error ") +"processing file:"+ newEntry.getResource().getPath() +
			"\n" +
			message;
		    logHarvesterError(msg.trim(),exc);
		    if ( !ignoreErrors) {
			throw (Exception) LogUtil.getInnerException(exc);
		    }
		    appendError(getStack(exc,false));
		    continue;
		}
            }
            //System.err.println("createEntry:" + newEntry);
            if (originalId != null) {
                entriesMap.put(originalId, newEntry);
            }

	    if(originalId!=null)
		idList.add(new String[] {originalId, newEntry.getId()});
            entriesToAdd.add(newEntry);
            cnt++;
        }
        currentStatus = "Done initializing entries";
        if (getAddMetadata() || getAddShortMetadata()) {
            currentStatus = "Adding metadata";
            int count = 0;
            for (Entry entry : entriesToAdd) {
                List<Entry> tmpList = new ArrayList<Entry>();
                tmpList.add(entry);
                count++;
		long t1= System.currentTimeMillis();
		Request myRequest = getRequest();
		myRequest.put(ATTR_MAKETHUMBNAILS,""+makeThumbnails);
                getEntryManager().addInitialMetadata(myRequest, tmpList, getAddMetadata(),
						     getAddShortMetadata());
		long t2= System.currentTimeMillis();
		//		System.err.println("addInitialMetadata:" + entry +" time:" + (t2-t1));
                currentStatus = "Added metadata for " + count + " entries. "
		    + (entriesToAdd.size() - count)
		    + " more entries to process";
		if ( !canContinueRunning(timestamp)) {
		    return;
		}
            }
	}
        currentStatus = "";
        status        = new StringBuffer();
        logHarvesterInfo("Inserting " + entriesToAdd.size() + " new entries");
        currentStatus="Inserting entries";
        getEntryManager().addNewEntries(getRequest(), entriesToAdd);
	totalAddedEntries+=entriesToAdd.size();
        currentStatus = "Done inserting " + entriesToAdd.size()
                      + " entries";
    }

    public void initEntry(Entry entry) {
	try {
	    if (getAddMetadata() || getAddShortMetadata()) {
		if(!entry.hasLocationDefined(getRequest())) {
		    //see if the group name is a county, city, state, etc
		    Place place;
		    String name =entry.getName();
		    /*
		    a bit of a hack for when we have something like:
		    colorado
		         boulder county
		    */
		    place = GeoUtils.getLocationFromAddress(GeoUtils.PREFIX_STATE+name,null);
		    //		    System.err.println("name:" + name +" p:" + place);
		    if(place==null) {
			//			System.err.println("Name:" + name +" parent:" +entry.getParentEntry());
			if(name.toLowerCase().indexOf("county")>=0 && entry.getParentEntry()!=null) {
			    String parentName  = entry.getParentEntry().getName();
			    place = GeoUtils.getLocationFromAddress(GeoUtils.PREFIX_COUNTY+name+","+parentName,null);
			    //			    System.err.println("trying:" + GeoUtils.PREFIX_COUNTY+name+","+parentName+ " " + place);
			}
		    }
		    //		System.err.println("initnewgroup:" + entry +" " + place);
		    if(place!=null) {
			entry.setLocation(place.getLatitude(), place.getLongitude());
		    }
		}
	    }

	} catch(Exception exc) {
	    throw new RuntimeException(exc);
	}
    }

    private EntryInitializer groupInitializer;
    private EntryInitializer getGroupInitializer() {
	final PatternHarvester theHarvester = this;
	if(groupInitializer==null)
	    groupInitializer =
		new EntryInitializer() {
		    @Override
		    public void initEntry(Entry entry) {
			theHarvester.initEntry(entry);
		    }
		    /* don't do this for now
		    @Override
		    public boolean checkForSynthEntry() {
			return false;
		    }
		    */


		};
	return groupInitializer;
    }

    private Hashtable<String,File> getFilesMap(File file) {
	Hashtable<String,File> filesMap = null;
	if(!file.isDirectory()) file = file.getParentFile();
	for(File f: file.listFiles()) {
	    if(f.getName().startsWith(".metadata_")) {
		if(filesMap==null)
		    filesMap = new Hashtable<String,File>();		    
		String name = f.getName().substring(".metadata_".length());
		filesMap.put(name, f);
	    }
	}
	return filesMap;
    }

    private String getDirNames(FileWrapper parentFile, Entry parentGroup,
                               List<String> dirToks, boolean makeGroup,
                               Hashtable<String, Entry> entriesMap)
	throws Exception {
        Request request = getRequest();
	Hashtable<String, String> idMap = new Hashtable<String, String>();
        //        if(dirToks.size()==0) return parentFile.toString();
        List names = new ArrayList();
        for (int i = 0; i < dirToks.size(); i++) {
            String filename = (String) dirToks.get(i);
            FileWrapper file = FileWrapper.createFileWrapper(parentFile + "/"
							     + filename);
            if ( !file.exists()) {
                file = FileWrapper.createFileWrapper(parentFile + "/"
						     + filename.replaceAll(" ", "_"));
            }
            Entry template =
                getEntryManager().getTemplateEntry(file.getFile(),
						   entriesMap,idMap,getFilesMap(file.getFile()));
            String name = ((template != null)
                           ? template.getName()
                           : filename);
            if ( !Utils.stringDefined(name)) {
                name = filename;
            }
	    name = getName(name,true);
            if (makeGroup && (parentGroup != null)) {
		if(getEntryManager().isSynthEntry(parentGroup)) {
		    if(debugHarvestFile)
			System.err.println("**** harvestFile:\n\tparentGroup is a synth entry. Skipping " + parentGroup);
		    return null;
		}

                Entry group = getEntryManager().findEntryFromName(request,parentGroup, name,false,
								  null,null,null,getGroupInitializer());
                if ((group == null) && (name.indexOf("_") >= 0)) {
                    String blankName = name.replaceAll("_", " ");
                    group = getEntryManager().findEntryFromName(request,parentGroup, blankName,false,
								null,null,null,getGroupInitializer());
                    if (group != null) {
                        name = blankName;
                    }
                }

		boolean isTopGroup =     getBaseGroup().equals(parentGroup);
                if (group == null) {
		    group = getEntryManager().findEntryFromTypes(request, parentGroup,name,
								 getEntryManager().getTypePatterns(folderPatterns));
		}

                if (group == null) {
		    boolean lastDir = i==dirToks.size()-1;
		    String theGroupType = null;
		    TypeHandler groupTypeHandler=getEntryManager().findTypeFromPatterns(folderPatterns,name);
		    if(groupTypeHandler==null && isTopGroup) {
			if(isTopGroup) {
			    groupTypeHandler=getEntryManager().findTypeFromPatterns(folderPatterns,"^ *top *$");
			}
		    }
		    //		    System.err.println("making group:"  + name +" type:" + groupTypeHandler);
		    if(groupTypeHandler!=null) theGroupType = groupTypeHandler.getType();
		    if(theGroupType==null) {
			theGroupType = lastDir?getLastGroupType():TypeHandler.TYPE_GROUP;
		    }
		    
		    if(!Utils.stringDefined(theGroupType))theGroupType = TypeHandler.TYPE_GROUP;
                    if (template != null) {
                        theGroupType = template.getType();
                    }
                    final FileWrapper dirFile     = file;
		    final PatternHarvester theHarvester = this;
                    EntryInitializer  initializer = new EntryInitializer() {
			    @Override
			    public void initEntry(Entry group) {
				theHarvester.initEntry(group);
				//				System.err.println("Group 1: " +group.getName() +" type:" + group.getTypeHandler());
				group.getTypeHandler().initializeGroupFromHarvest(group,  dirFile);
			    }
			    @Override
			    public File getMetadataFile(Entry entry,
							String fileArg) {
				File f = new File(dirFile.toString()
						  + File.separator + "." + fileArg);

				return f;
			    }
			};


                    group = getEntryManager().makeNewGroup(request,parentGroup, name,
							   getUser(), template, theGroupType, initializer);





                    String originalId = null;
                    if (template != null) {
                        originalId =
                            (String) template.getProperty(ATTR_ORIGINALID);
                    }
                    if (originalId != null) {
                        group.putProperty(ATTR_ORIGINALID, originalId);
                    }
                    //System.err.println("createGroup:" + group);

                    if (originalId != null) {
                        entriesMap.put(originalId, group);
                    }
                    idList.add(new String[] { group.getId(), originalId });

                    //                    System.err.println ("New group:" + group.getName() +" ID: " + group.getProperty(ATTR_ORIGINALID));
                }
                parentGroup = group;
            }
            names.add(name);
            parentFile = file;
        }

        return Utils.join(names,Entry.PATHDELIMITER);
    }

    private Date parseDate(String value) throws Exception {
        Exception lastException = null;
        for (SimpleDateFormat sdf : getSDF()) {
            try {
                return sdf.parse(value);
            } catch (Exception exc) {
                lastException = exc;
            }
        }
        if (lastException != null) {
            throw lastException;
        }

        return null;
    }

    public static void main(String[] args) {

    }

    private Entry processFile(HarvesterFile fileInfo, FileWrapper f,
                             Hashtable<String, Entry> entriesMap)
	throws Exception {
	//        logHarvesterInfo("processFile:" + f);
        Request request = getRequest();
        Matcher matcher = null;
        return harvestFile(fileInfo, f, matcher, entriesMap);
    }

    private boolean isFileOk(HarvesterFile harvesterFile) {
	FileWrapper f = harvesterFile.getFile();
	String relativeFilePath = harvesterFile.getRelativeFilePath();
	if(stringDefined(topPatternString)) {
	    String pattern = "^/" + topPatternString+"/";
	    String before = relativeFilePath;
	    relativeFilePath= relativeFilePath.replaceAll(pattern,"/");
	    //	    System.err.println("pattern:" + pattern +" initial:" + before +" after:" + relativeFilePath);
	}
	//	System.err.println("root dir:" + harvesterFile.getRootDir() +" relative file path:" + relativeFilePath);

        String fileName = f.getName();
        String _fileName = fileName.toLowerCase();
        if (_fileName.equals("readme") || _fileName.equals("readme.txt"))  return true;
        //check if its a hidden file
        boolean isPlaceholder = fileName.equals(FILE_PLACEHOLDER);
        boolean isEntryXml    = isEntryXml(fileName);
        if ( !isPlaceholder) {
            if (f.getName().startsWith(".")) {
                logHarvesterInfo("File is hidden file:" + f);
		skipBuff.append("File is hidden file:" + relativeFilePath+"\n");
                return false;
            }
        }

        if (fileName.equals("ramadda.properties")
	    || fileName.equals(".this.ramadda.xml")) {
            return false;
        }
        relativeFilePath = relativeFilePath.replace("\\", "/");

        if (Utils.listNotEmpty(filePatterns)) {
	    if(!PatternHolder.checkPatterns(filePatterns,relativeFilePath)) {
                debug("file:<i>" + relativeFilePath + "</i> does not match pattern");
                logHarvesterInfo("file:" + relativeFilePath + " does not match pattern");
		skipBuff.append("No patterns match:" + relativeFilePath+"\n");
                return false;
            }
        }
	if(sizeLimit>=0) {
	    if(sizeLimit>f.length()) {
                logHarvesterInfo("file:" + relativeFilePath+ " over size limit:" + f.length());
		skipBuff.append("file:" + relativeFilePath+ " over size limit:" + f.length()+"\n");
		return false;
	    }
	}

        if (Utils.listNotEmpty(notfilePatterns)) {
	    if(PatternHolder.checkPatterns(notfilePatterns,relativeFilePath)) {
		logHarvesterInfo("excluding file because it matches the NOT pattern:"
				 + relativeFilePath);
                skipBuff.append("file excluded from the NOT pattern:" + relativeFilePath+"\n");
		return false;

            }
        }

        debug("file:<i>" + relativeFilePath + "</i> matches pattern");
	return true;
    }

    private boolean isEntryXml(String fileName) {
        return fileName.endsWith(".entry.xml")
	    || fileName.endsWith(".ramadda.xml");
    }

    public Entry harvestFile(HarvesterFile fileInfo, FileWrapper fileWrapper,
                             Matcher matcher,
                             Hashtable<String, Entry> entriesMap)
	throws Exception {
        Request request = getRequest();
        Entry  baseGroup = getBaseGroup();
	//Don't harvest under synth entries
	if(getEntryManager().isSynthEntry(baseGroup)) {
	    if(debugHarvestFile)
		System.err.println("**** harvestFile:\n\tbaseGroup is a synth entry. Skipping " + baseGroup);
	    return null;
	}

	String filePath      = fileWrapper.toString();
        filePath = filePath.replace("\\", "/");
        String fileName   = fileWrapper.getName();
	if(debugHarvestFile)
	    System.err.println("**** harvestFile:\n\tbaseGroup:" + baseGroup +"\n\tfile:" + fileWrapper);
        boolean isPlaceholder = fileName.equals(FILE_PLACEHOLDER);
        TypeHandler typeHandler      = getTypeHandler(TypeHandler.TYPE_FINDMATCH);
        TypeHandler typeHandlerToUse = null;
        boolean     isEntryXml       = isEntryXml(filePath);
        Entry       templateEntry    = null;
	Hashtable<String,File> filesMap = getFilesMap(fileWrapper.getFile());
	Hashtable<String, String> idMap = new Hashtable<String, String>();

        if (isEntryXml) {
            templateEntry = getEntryManager().parseEntryXml(fileWrapper.getFile(),
							    EntryManager.INTERNAL.YES,
							    EntryManager.TEMPLATE.NO,
							    entriesMap,idMap,filesMap).get(0);
        } else {
            templateEntry = getEntryManager().getTemplateEntry(fileWrapper.getFile(), entriesMap,idMap,filesMap);
        }

        if (templateEntry != null) {
            typeHandlerToUse = templateEntry.getTypeHandler();
        }

        if (typeHandlerToUse == null) {
	    typeHandlerToUse = getEntryManager().findTypeFromPatterns(typePatterns, filePath);
	}

        if ((typeHandlerToUse == null)
	    && typeHandler.getType().equals(TypeHandler.TYPE_FINDMATCH)) {
	    typeHandlerToUse = getEntryManager().findDefaultTypeHandler(null,filePath);
        }

        if (typeHandlerToUse == null) {
            if ( !typeHandler.getType().equals(TypeHandler.TYPE_FINDMATCH)) {
                typeHandlerToUse = typeHandler;
            } else {
                typeHandlerToUse =
                    getRepository().getTypeHandler(TypeHandler.TYPE_FILE);
            }
        }

        String dirPath     = fileWrapper.getParentFile().toString();
	File theFile= new File(dirPath);
	filesMap = getFilesMap(theFile);
        Entry dirTemplateEntry =
            getEntryManager().getTemplateEntry(theFile, entriesMap,idMap,filesMap);

	if(debugHarvestFile)    System.err.println("\tdirPath 1:" + dirPath);
        dirPath =
            dirPath.substring(fileInfo.getRootDir().toString().length()).replace("\\", "/");
	if(debugHarvestFile)    System.err.println("\tdirPath 2:" + dirPath);

        String dirGroup  = null;
        if (!noTree) {
	    List<String> dirToks = Utils.split(dirPath, "/", true, true);
            dirGroup = getDirNames(fileInfo.getRootDir(), baseGroup, dirToks,
                                   !getTestMode()
                                   && (groupTemplate.indexOf("${dirgroup}")
                                       >= 0), entriesMap);
	    //Might have been a synth entry down the chain
	    if(dirGroup==null) {
		return null;
	    }
            dirGroup = dirGroup.replace("\\", "/");
	    if(debugHarvestFile)    System.err.println("\tdirGroup:" + dirGroup);
        }

        Hashtable entryValues       = new Hashtable();
        Date      fromDate  = null;
        Date      toDate    = null;
        String    tag       = tagTemplate;
        String    groupName = groupTemplate;
        String    name      = nameTemplate;
        String    desc      = descTemplate;

        //        System.err.println("pattern names:" + patternNames);
        for (int dataIdx = 0;
	     (matcher != null) && (dataIdx < patternNames.size());
	     dataIdx++) {
            String dataName = patternNames.get(dataIdx);
            if ( !Utils.stringDefined(dataName)) {
                continue;
            }
            Object value = matcher.group(dataIdx + 1);
            if (dataName.equals("fromdate")) {
                value = fromDate = parseDate((String) value);
            } else if (dataName.equals("todate")) {
                value = toDate = parseDate((String) value);
            } else {
                value = typeHandlerToUse.convert(dataName, (String) value);
                groupName = groupName.replace("${" + dataName + "}",
					      value.toString());
                name = name.replace("${" + dataName + "}", value.toString());
                desc = desc.replace("${" + dataName + "}", value.toString());
                entryValues.put(dataName, value);
            }
        }

        Object[] values = typeHandlerToUse.makeEntryValues(entryValues);
        String   ext    = IO.getFileExtension(filePath);
        if (ext.startsWith(".")) {
            ext = ext.substring(1);
        }
        tag = tag.replace("${extension}", ext);

        Date   createDate = new Date(fileWrapper.lastModified());

        if (fromDate == null) {
            fromDate = toDate;
        }
        if (toDate == null) {
            toDate = fromDate;
        }

        if (fromDate == null) {
            //Don't try to pull the date from the filename for now
            //            fromDate = Utils.extractDate(applyMacros(name, createDate, fromDate, toDate, filename));
        }
        if (toDate == null) {
            toDate = fromDate;
        }

        if (fromDate == null) {
            fromDate = createDate;
        }
        if (toDate == null) {
            toDate = createDate;
        }

        if (templateEntry != null) {
            if (templateEntry.hasDate()) {
                fromDate = new Date(templateEntry.getStartDate());
                toDate   = new Date(templateEntry.getEndDate());
            }
        }

        if (dirGroup != null) {
            groupName = groupName.replace("${dirgroup}", dirGroup);
            groupName = applyMacros(groupName, createDate, fromDate, toDate,
                                    fileName);
        }
        name = applyMacros(name, createDate, fromDate, toDate, fileName);
        desc = applyMacros(desc, createDate, fromDate, toDate, fileName);
        desc = desc.replace("${name}", name);

        if (templateEntry != null) {
            if (Utils.stringDefined(templateEntry.getName())) {
                name = templateEntry.getName();
            }
            if (Utils.stringDefined(templateEntry.getDescription())) {
                desc = templateEntry.getDescription();
            }
            groupName =
                templateEntry.getTypeHandler().applyTemplate(request,templateEntry,
							     groupName);
        }

	name = getName(name,false);

	if(debugHarvestFile)    System.err.println("\tgroup name:" + groupName);

        if (getTestMode()) {
            debug("\tname: " + name + "\n\tgroup:" + groupName
                  + "\n\tfromdate:" + getDateHandler().formatDate(fromDate));
            if (values != null) {
                for (int i = 0; i < values.length; i++) {
                    debug("\tvalue: " + values[i]);
                }
            }

            return null;
        }

        boolean                createIfNeeded = !getTestMode();
        final PatternHarvester theHarvester   = this;
        Entry                  group;
	groupName = getName(groupName,true);
	if(noTree) {
	    group =  baseGroup;
	    if(debugHarvestFile)    System.err.println("\tusing base group:" + group);
	} else {
	    group= getEntryManager().findEntryFromName(request,baseGroup,
						       groupName, createIfNeeded,
						       folderPatterns,
						       getLastGroupType(),
						       dirTemplateEntry,
						       getGroupInitializer());
	    if(group!=null) {
		if(debugHarvestFile)
		    System.err.println("Group 2: " +group.getName() +" type:" + group.getTypeHandler());
	    }

	    if(debugHarvestFile)
		System.err.println("\tgroup from findEntry:" + group);
	}


        if (group == null) {
	    return null;
        }
	if(getEntryManager().isSynthEntry(group)) {
	    if(debugHarvestFile)    System.err.println("\tgroup is synth entry. Stopping subtree harvest:" + group);
	    return null;
	}



        //If its just a placeholder then all we need to do is create the group and return
        if (isPlaceholder) {
	    if(debugHarvestFile)    System.err.println("\twas a placeholder");
            return null;
        }
        String tmpName = fileWrapper.getName().toLowerCase();
        if (tmpName.equals("readme") || tmpName.equals("readme.txt")) {
            if (group.getDescription().length() > 0) {
                return null;
            }
	    String text = IO.readContents(fileWrapper.toString(), "");
	    if(!stringDefined(text))  return null;
            group.setDescription(HU.pre(text,HU.style("max-height:300px;overflow-y:auto;")));
            getEntryManager().updateEntry(request, group);
            return null;
        }

        if (tmpName.equals("thumbs.sb")) {
            return null;
        }

        if (tmpName.startsWith("thumb_")) {
	    return null;
	}
        if (tmpName.endsWith(".thm")) {
            return null;
        }

        //        System.err.println("Harvested file:" + f);
        Entry entry = templateEntry;
	if(templateEntry!=null)
            getRepository().getMetadataManager().initNewEntry(request,templateEntry, null);	    

        if (entry == null) {
            entry = typeHandlerToUse.createEntry(getRepository().getGUID());
        } else {
            //            System.err.println("\tcreated entry from entry.xml template");
        }

        Resource resource;
        if (moveToStorage) {
            File fromFile;
	    if(fileWrapper.isRemoteFile()) {
		File tmp = getStorageManager().getTmpFile(fileName);
		System.err.println("copying:" +fileWrapper);
		fileWrapper.copyFileTo(tmp);
		System.err.println("done copying");
		fromFile = tmp;
	    } else {
		fromFile = fileWrapper.getFile();
	    }
	    //	    System.err.println("FILE:" + fromFile.exists()+ "  "+ fromFile);
            File newFile = getStorageManager().moveToStorage(
							     null, fromFile,
							     getStorageManager().getStorageFileName(
												    getStorageManager().getOriginalFilename(fromFile.getName())));
            resource = new Resource(newFile.toString(),
                                    Resource.TYPE_STOREDFILE);
        } else {
	    if(getStorageManager().isS3(filePath)) {
		resource = new Resource(filePath, Resource.TYPE_S3,fileWrapper.length());
	    } else {
		resource = new Resource(filePath, Resource.TYPE_FILE);
	    }
        }
        entry.setUser(getUser());

        Date now = new Date();
        if (isEntryXml) {
            if ( !entry.hasCreateDate()) {
                entry.setCreateDate(now.getTime());
            }
        } else {
            if (getGenerateMd5()) {
                resource.setMd5(IOUtil.getMd5(resource.getPath()));
            }
            //We used to use the file create date as the entry create and change date. This is wrong so we now use the current time
            Date changeDate = now;
            long createTime = now.getTime();
            if (entry.hasCreateDate()) {
                createTime = entry.getCreateDate();
            }

            entry.initEntry(name, desc, group, getUser(), resource, "",
                            Entry.DEFAULT_ORDER, createTime,
                            changeDate.getTime(), fromDate.getTime(),
                            toDate.getTime(), values);

	    getEntryManager().parentageChanged(group,true);
	}

	if(pushGeo && !entry.isGeoreferenced(request)) {
	    Entry ancestor = group;
	    while(ancestor!=null) {
		if(ancestor.isGeoreferenced(request)) break;
		ancestor = ancestor.getParentEntry();
	    }
	    if(ancestor!=null) {
		entry.setNorth(ancestor.getNorth(request));
		entry.setWest(ancestor.getWest(request));		
		entry.setSouth(ancestor.getSouth(request));
		entry.setEast(ancestor.getEast(request));		
	    }
	}

        entry.setParentEntry(group);

        //If it is an image then we create a thumbnail for it in the JpegMetadataHandler
        //else we check if there is a .thm file
        if ( !Utils.isImage(resource.getPath())) {
            File thumbnail = null;
            File tmp;
	    File dir = theFile;

	    String noExtension = IO.stripExtension(resource.getPath());
	    String noExtensionName = IOUtil.getFileTail(noExtension);
	    String extensionName = IOUtil.getFileTail(resource.getPath());
	    String imageName=null;

	    //Check for mac .thm files
            tmp = new File(noExtension + ".thm");
            if (tmp.exists()) {
                thumbnail = tmp;
		imageName = IO.stripExtension(thumbnail.getName())   + ".jpg";
            }
            if (thumbnail == null) {
                tmp = new File(noExtension + ".THM");
                if (tmp.exists()) {
                    thumbnail = tmp;
		    imageName = IO.stripExtension(thumbnail.getName())   + ".jpg";
                }
	    }

	    if(imageName==null) {
		for(String suffix:new String[]{".jpg",".jpeg",".png",".gif"}) {
		    tmp = new File(IOUtil.joinDir(dir,"thumb_"+noExtensionName+suffix));
		    //		    System.err.println("trying:" + tmp);
		    if (tmp.exists()) {
			thumbnail = tmp;
			imageName = thumbnail.toString();
			break;
		    }
		    tmp = new File(IOUtil.joinDir(dir,"thumb_"+extensionName+suffix));
		    //		    System.err.println("trying:" + tmp);
		    if (tmp.exists()) {
			thumbnail = tmp;
			imageName = thumbnail.toString();
			break;
		    }

		}
	    }

	    //	    System.err.println("thumbnail:" + thumbnail);
	    //	    System.err.println("imageName:" + imageName);	    
            if (imageName!=null && thumbnail != null && thumbnail.exists()) {
                String newThumbFile =
                    getStorageManager().copyToEntryDir(entry, thumbnail,
						       IOUtil.getFileTail(imageName)).getName();
                getMetadataManager().addMetadata(request,entry,
						 new Metadata(getRepository().getGUID(),
							      entry.getId(),
							      getMetadataManager().findType(ContentMetadataHandler.TYPE_THUMBNAIL),
							      false, newThumbFile, null, null, null,
							      null));

            }
        }

        return initializeNewEntry(fileInfo, fileWrapper, entry);

    }

    public Entry initializeNewEntry(HarvesterFile fileInfo,
                                    FileWrapper originalFile, Entry entry) {
        return entry;
    }

    public void clearCache() {
        lastRunTime = 0;
        super.clearCache();
    }

    public String getLastGroupType() {
	return lastGroupType;
    }

}


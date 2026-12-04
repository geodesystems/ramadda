/**
   Copyright (c) 2008-2025 Geode Systems LLC
   SPDX-License-Identifier: Apache-2.0
*/


var ID_SEARCH_ATTRIBUTES = 'searchattributes';
var ID_EXPAND_WIKI_MENU = 'expandwikimenu';
var ID_EXPANDED_WIKI_MENU = 'expandedwikimenu';
var ID_UNEXPANDED_WIKI_MENU = 'unexpandedwikimenu';
var ID_LLM_LOADING='llm-loading';
var ID_LLM_PROMPT_PREFIX = 'llm-prompt-prefix';
var ID_LLM_PROMPT_SUFFIX = 'llm-prompt-suffix';
var ID_TRANSCRIBE_ADD_FILE='transcribe_addfile';
var ID_TRANSCRIBE_LABEL='transcribe_label';
var ID_TRANSCRIBE_PEN='transcribe_pen';
var ID_TRANSCRIBE_PLAY='transcribe_play';
var ID_TRANSCRIBE_DELETE='transcribe_delete';
var ID_TRANSCRIBE_TEXT='transcribe_text';
var ID_TRANSCRIBE_LOADING='transcribe_loading';

var CLASS_WIKI_POPUP_MENU_ITEM='wiki-popup-menu-item';
var CLASS_WIKI_POPUP_HEADER='wiki-editor-popup-header';

var wikiPopup = null;
if(!window.WikiUtil) {
    window.WikiUtil = {
	initWikiEditor(entry, wikiId, textId,cbxId) {
            let textBlock = textId +'_block';
            let wikiBlock = wikiId +'_block';
            jqid(cbxId).click(() => {
		let editor = WikiUtil.getWikiEditor(wikiId);
		let on  = HU.isChecked(jqid(cbxId));
		if(on) {
                    jqid(textBlock).css(CSS_DISPLAY,DISPLAY_NONE);
                    jqid(wikiBlock).css(CSS_DISPLAY,DISPLAY_BLOCK);
                    let val = jqid(textId).val();
                    editor.getEditor().setValue(val,8);
                    jqid(wikiId).focus();
		} else {
                    let val = editor.getEditor().getValue();
                    jqid(textId).val(val);
                    jqid(textBlock).css(CSS_DISPLAY,DISPLAY_BLOCK);
                    jqid(wikiBlock).css(CSS_DISPLAY,DISPLAY_NONE);
                    jqid(textId).focus();
		}
            })
	},
	handleWikiEditorSubmit: function() {
            if (!this.wikiEditors) return;
            for (a in this.wikiEditors) {
		let editor= this.wikiEditors[a];
		editor.handleSubmit();
            }
	},
	applyTextFromHidden: function() {
            if (!this.wikiEditors) return;
            for (a in this.wikiEditors) {
		let editor= this.wikiEditors[a];
		editor.applyTextFromHidden();
            }
	},
	getWikiEditor: function(id) {
            if (!this.wikiEditors) return null;
            return  this.wikiEditors[id];
	},
	addWikiEditor:function(editor,id) {
            if(!this.wikiEditors)  this.wikiEditors={};
            id = id || editor.getId();
            this.wikiEditors[id] = editor;
	},

	insertDisplayText:function(id, value) {
	    let type = window.globalDisplayTypesMap[value];
	    if(!type) {
		WikiUtil.insertText(value);
		return;
	    }
	    let t = '{{';
	    if(type.type=='group') {
		t+='group ';
	    } else  {
		t +='display_' + type.type +' ';
	    }
	    if(type.wiki)  t += type.wiki;
	    t+='}} ';
	    if(wikiPopup)
		wikiPopup.hide();
	    WikiUtil.insertText(id,t);
	},

	chooseInsertText:function(id, attr,value,help) {
	    value = value.replace(/&quot;/g,'').replace(/"/g,'');
	    let values=value.split('|');
	    let html = '';
	    values.forEach(v=>{
		let link =HU.div([ATTR_CLASS,HU.classes(CLASS_MENU_ITEM,CLASS_CLICKABLE),
				  'data-id',id,
				  'data-attr',attr,
				  ATTR_DATA_VALUE,v],v);
		html+=link;
	    });
	    html = HU.div([ATTR_STYLE,
			   HU.css(CSS_MIN_WIDTH,HU.px(200),
				  CSS_MAX_HEIGHT,HU.px(200),
				  CSS_OVERFLOW_Y,OVERFLOW_AUTO,
				  CSS_MARGIN_BOTTOM,HU.px(5))],
			  html);
	    if(help) {
		html = HU.center(HU.div([ATTR_STYLE,HU.css(CSS_MARGIN,HU.px(5))],
					HU.href(RamaddaUtil.getUrl(help),'Help',
						[ATTR_TARGET,'_help',
						 ATTR_CLASS,CLASS_BUTTON]))) +
		    html;
	    }
	    let dialog =HU.makeDialog(
		{content:html,
		 title:'Select value for' + SPACE + attr,
		 header:true,
		 sticky:true,
		 draggable:true,
		 modal:true});
	    
	    HU.findClass(dialog,CLASS_BUTTON).button();
	    
	    HU.findClass(dialog,CLASS_CLICKABLE).click(function(){
		WikiUtil.insertText(id,$(this).attr('data-attr')+'=' +
				    HU.quote($(this).attr(ATTR_DATA_VALUE)));
		dialog.remove();
	    });
	},

	insertText:function(id, value,newLine) {
	    HU.hidePopupObject();
	    let popup = HU.getTooltip();
	    if(popup)
		popup.hide();
	    let handler = getHandler(id);
	    if (handler) {
	    	handler.insertText(value);
		return;
	    }
	    let editor = WikiUtil.getWikiEditor(id);
	    if (editor) {
		editor.insertAtCursor(value);
		return;
	    }
	    let textComp = GuiUtils.getDomObject(id);
	    if (textComp) {
		WikiUtil.insertAtCursor(id, textComp.obj, value,newLine);
	    }
	},

	insertAtCursor:function(id, myField, value,newLine) {
	    let editor = WikiUtil.getWikiEditor(id);
	    if(value.entryId && editor) {
		editor.handleEntryLink(value.entryId, value.name,null,false,value);
		return;
	    }

	    if (editor) {
		value = Utils.decodeText(value);    
		editor.insertAtCursor(value);
		return;
	    }

	    HU.insertIntoTextarea(myField,value,newLine);
	},

	insertTags:function(id, tagOpen, tagClose, sampleText) {
	    HU.hidePopupObject();
	    let handler = getHandler(id);
	    if (handler) {
		handler.insertTags(tagOpen, tagClose, sampleText);
		return;
	    }
	    let editor = WikiUtil.getWikiEditor(id);
	    if(editor) {
		editor.insertTags(tagOpen,tagClose, sampleText);
		return;
	    }
	    console.log('Could not find editor:' + id);
	},

	// apply tagOpen/tagClose to selection in textarea,
	// use sampleText instead of selection if there is none
	insertTagsInner:function(id, txtarea, tagOpen, tagClose, sampleText) {
	    let selText, isSample = false;
	    tagOpen = Utils.decodeText(tagOpen);
	    tagClose = Utils.decodeText(tagClose);    
	    let editor = WikiUtil.getWikiEditor(id);
	    if (editor) {
		editor=editor.getEditor();
		let text = tagOpen + tagClose + ' ';
		let cursor = editor.getCursorPosition();
		editor.insert(text);
		if (tagOpen.endsWith('\n')) {
		    cursor.row++;
		    cursor.column = 0;
		} else {
		    cursor.column += tagOpen.length;
		}
		editor.selection.moveTo(cursor.row, cursor.column);
		editor.focus();
		return;
	    }


	    if (txtarea.selectionStart || txtarea.selectionStart == '0') { // Mozilla
		//save textarea scroll position
		let textScroll = txtarea.scrollTop;
		//get current selection
		txtarea.focus();
		let startPos = txtarea.selectionStart;
		let endPos = txtarea.selectionEnd;
		selText = txtarea.value.substring(startPos, endPos);
		//insert tags
		txtarea.value = txtarea.value.substring(0, startPos) +
		    tagOpen + selText + tagClose +
		    txtarea.value.substring(endPos, txtarea.value.length);
		if (isSample) {
		    txtarea.selectionStart = startPos + tagOpen.length;
		    txtarea.selectionEnd = startPos + tagOpen.length + selText.length;
		} else {
		    txtarea.selectionStart = startPos + tagOpen.length + selText.length + tagClose.length;
		    txtarea.selectionEnd = txtarea.selectionStart - tagClose.length;
		}
		//restore textarea scroll position
		txtarea.scrollTop = textScroll;
		return;
	    }

	    if (document.selection && document.selection.createRange) { // IE/Opera
		//save window scroll position
		let winScroll;
		if (document.documentElement && document.documentElement.scrollTop)
		    winScroll = document.documentElement.scrollTop
		else if (document.body)
		    winScroll = document.body.scrollTop;
		//get current selection  
		txtarea.focus();
		let range = document.selection.createRange();
		selText = range.text;
		//insert tags
		range.text = tagOpen + selText + tagClose;
		//mark sample text as selected
		if (isSample && range.moveStart) {
		    if (window.opera)
			tagClose = tagClose.replace(/\n/g, '');
		    range.moveStart('character', -tagClose.length - selText.length);
		    range.moveEnd('character', -tagClose.length);
		}
		if (range.select) {
		    range.select();
		}
		//restore window scroll position
		if (document.documentElement && document.documentElement.scrollTop)
		    document.documentElement.scrollTop = winScroll
		else if (document.body)
		    document.body.scrollTop = winScroll;
	    }
	}
    }
}

function  WikiEditor(entryId, formId, id, hidden,argOptions) {
    if(formId) {
	let _this = this;
	//If we are editing then listen for the submit and clear the editorChanged flag
	jqid(formId).submit(()=>{
	    this.editorChanged = false;
	    return true;
	});
	$(window).bind('beforeunload', ()=>{
	    if(this.editorChanged) {
		return 'Changes have been made. Are you sure you want to exit?';
	    }
	});
    }

    this.entryId  = entryId;
    this.ID_WIKI_PREVIEW = 'preview';
    this.ID_WIKI_PREVIEW_INNER = 'preview_inner';
    this.ID_WIKI_PREVIEW_LIVE = 'preview_live';
    this.ID_WIKI_PREVIEW_CONTENTS = 'preview_contents';	
    this.ID_WIKI_PREVIEW_OPEN= 'preview_open';
    this.ID_WIKI_PREVIEW_CLOSE = 'preview_close';
    this.ID_WIKI_PREVIEW_WORDCOUNT = 'preview_wordcount';
    this.ID_WIKI_PREVIEW_COPY = 'preview_copy';
    this.ID_WIKI_PREVIEW_DOWNLOAD = 'preview_download';
    this.ID_WIKI_MESSAGE = 'message';
    this.ID_WIKI_MENUBAR   = 'menubar';
    this.ID_WIKI_POPUP_EDITOR = 'wiki-popup-editor';
    this.ID_WIKI_POPUP_OK= 'wiki-popup-ok';
    this.ID_WIKI_POPUP_CANCEL= 'wiki-popup-cancel';
    this.ID_WIKI_POPUP_TIDY ='wiki-popup-tidy';
    this.ID_WIKI_POPUP_COMPACT ='wiki-popup-compact';
    this.ID_LLM_INPUT = 'llm-input';

    this.initAttributes();
    let options = {
        autoScrollEditorIntoView: true,
        copyWithEmptySelection: true,
        //            theme:'ace/theme/solarized_light',
    };
    if (argOptions)
        $.extend(options, argOptions);
    
    let authToken = options.authToken;
    delete options.authToken;
    $.extend(this,
	     {id:id,
	      authToken:authToken,
	      editor:ace.edit(id),
	      formId:formId,
	      hidden:hidden});
    this.myDiv =  jqid(this.getId());
    WikiUtil.addWikiEditor(this);
    Utils.initDragAndDrop(this.getDiv(),
			  event=>{
			      let pos = this.lastPosition =  this.getEditor().renderer.screenToTextCoordinates(event.clientX, event.clientY);
			      let Range = ace.require('ace/range').Range;
			      let range =new Range(pos.row, pos.column, pos.row, pos.column+5);
			      if(this.dragMarker)    this.editor.session.removeMarker(this.dragMarker);
			      this.dragMarker = this.getEditor().session.addMarker(range, 'ace_active_char', 'text', false);
			  },
			  event=>{
			      this.clearDragAndDrop();
			  },
			  (event,item,result,wasDrop) =>{
			      this.clearDragAndDrop();

			      if(!wasDrop) {
				  this.lastPosition = this.getEditor().getCursorPosition();
			      }

			      Ramadda.handleDropEvent(event, item, result, this.entryId,this.authToken,
						      (data, entryid, name,isImage)=>{
							  this.handleEntryLink(entryid, name,this.lastPosition,true,{isImage:isImage});
						      });
			  });



    this.editor.setBehavioursEnabled(false);
    this.editor.setDisplayIndentGuides(false);
    this.editor.setKeyboardHandler('emacs');
    this.editor.setShowPrintMargin(false);
    this.editor.getSession().setUseWrapMode(true);
    this.editor.setOptions(options);
    this.editor.session.setMode('ace/mode/ramadda');
    this.toolbar = jqid(this.getId() +'_toolbar');

    this.editor.container.addEventListener('contextmenu', (e) =>{
	e.preventDefault();
	this.handlePopupMenu(e);
    });
    this.editor.container.addEventListener('mouseup', (e) =>{
	this.handleMouseUp(e);
    });
    this.editor.container.addEventListener('dblclick', (e) =>{
	if(e.shiftKey) {
    	    this.handleMouseUp(e,null, true);
	}
    });    
    this.editor.container.addEventListener('mouseleave', (e) => {
	this.handleMouseLeave(e);
    });
    this.editor.container.addEventListener('mousemove', (e) => {
	this.handleMouseMove(e);
    });

    this.editor.getSession().on('change', (e)=> {
	this.editorChanged = true;
	if(this.previewShown && this.previewLive) {
	    if(this.previewPending) return;
	    this.previewPending = setTimeout(()=>{
		this.previewPending = null;
		this.doPreview(this.entryId,true);
	    },100);
	}

    });

    this.getBlock().find('#' + this.id).append(
	HU.div([ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_NONE),
		ATTR_CLASS,'wiki-editor-message',
		ATTR_ID,this.domId(this.ID_WIKI_MESSAGE)]));
    this.wikiInitDisplaysButton();
    this.initTagSearch();

    this.jq('previewbutton').click(()=>{
	HU.hidePopupObject();
	this.doPreview(this.entryId);
    });
    this.jq('color').click((event)=>{
	HU.hidePopupObject();
	this.doColor(event);
    });	
    this.jq('find').click(()=>{
	HU.hidePopupObject();
	this.doFind();
    });	
    this.jq('wordcount').click(()=>{
	HU.hidePopupObject();
	this.doWordcount();
    });	
    this.jq('rewrite').click(()=>{
	HU.hidePopupObject();
	this.doLlm();
    });
    this.jq('transcribe').click(()=>{
	HU.hidePopupObject();
	if(!this.transcriber) {
	    this.transcriber = new Transcriber(this,{entryId:this.entryId});
	}
	this.transcriber.doTranscribe();
    });    
    this.jq('tidy').click(()=>{
	HU.hidePopupObject();
	this.doTidy();
    });	    
}

WikiEditor.prototype = {
    getId:function() {
	return this.id;
    },

    domId:function(suffix) {
	return this.getId() +'_'+ suffix;
    },

    getTranscribeAnchor:function() {
	return this.getScroller()
    },
    handleTranscribeText:function(val) {
	this.getEditor().session.insert(this.getEditor().getCursorPosition(), val.trim());
    },
    handleEntryLink:function(entryId, name,pos,isNew,opts) {
        $.getJSON(HU.url(RamaddaUtil.getUrl('/wiki/getmacros'),
			 ARG_ENTRYID,entryId), data=>{
			     let extra = [];
			     data.forEach(macro=>{
				 if(!macro.macro && macro.tag) {
				     extra.push({label:macro.label,
						 value:macro.tag});
				     return;
				 }

				 extra.push({label:macro.label+ ' - macro',
					     value:'{{macro name=\"' + macro.name+'\" ' +
					     (macro.properties??'')+'  entry=\"${entryid}\"}}'});
				 let m = macro.macro.trim();
				 let  parts = m.split('#entry="${entry}"');
				 m = parts.join('entry='+entryId);
				 extra.push({label:macro.label+ ' - wiki text', value:m});
			     });
			     this.handleEntryLinkInner(entryId, name,pos,isNew,opts,extra);
			 }).fail(data=>{
			     console.log('failed to get macros');
			     this.handleEntryLinkInner(entryId, name,pos,isNew,opts);
			 });
    },
    handleEntryLinkInner:function(entryId, name,pos,isNew,opts,extra) {	
	let html =  HU.center(HU.b(name));
	if(isNew) {
	    html +=HU.br('The new entry has been added. What do you want to insert into the document?');
	} else {
	    html +=HU.br('What do you want to insert into the document?');
	}
	let what = [];
	const what_id = 'ID';
	const what_commaid = ',ID';	
	const what_import = 'Import';	
	const what_entry_id = 'entry=ID' ;	    
	const what_link = 'Link';
	const what_wiki_text = 'Wiki Text';	    
	const what_description = 'Description';
	const what_image = 'Image';
    	const what_map = 'Map';
	const what_editable_map = 'Editable map';
	const what_tree = 'Tree';
	const what_grid = 'Grid';
	const what_gallery = 'Gallery';	    
	const what_children_ids = 'Children IDS';
	const what_children_links = 'Children Links';
	const what_nothing='nothing';
	const what_thumbnail = 'Thumbnail';

	if(isNew) {
	    if(opts.isImage) what.push(what_image);
	    what.push(what_id);
	    what.push(what_commaid);	    
	    what.push(what_entry_id);
	    what.push(what_link);
	    what.push(what_nothing);
	} else {
	    what.push(what_id);
	    what.push(what_commaid);
	    what.push(what_entry_id);	    
	    what.push(what_link);
	    what.push(what_wiki_text);	    
	    what.push(what_description);
	    if(opts.isImage) {
		what.push(what_image);
	    }
	    what.push(what_thumbnail);
	    if(opts.isGeo) 
		what.push(what_map);
	    if(opts.entryType=='geo_editable_json') 
		what.push(what_editable_map);

	    if(opts.isGroup) {
		what.push(what_tree);
		what.push(what_grid);
		what.push(what_gallery);	    
	    }

	    what.push(what_import);	    
	    what.push(what_children_ids);
	    what.push(what_children_links);
	}

	if(extra) {
	    extra.forEach(e=>{
		if(e.label) {
		    let  value = e.value;
		    if(entryId && value) {
			value = value.replace(/\${entryid\}/g,entryId);
			value = value.replace(/#entry=/g,'entry=');
		    }
		    what.push({label:e.label,
			       value:'base64:'+window.btoa(value)});
		} else {
		    what.push(e);
		}
	    });
	}

	html += HU.select('',[ATTR_ID, this.domId('addtype')],what,this.lastWhat);
	html += HU.p();
	html += HU.buttons([
	    HU.div([ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_INLINE_BLOCK),
		    ATTR_CLASS,CLASS_BUTTON,
		    ATTR_ID,this.domId('addok')],LABEL_OK),
	    HU.div([ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_INLINE_BLOCK),
		    ATTR_CLASS,CLASS_BUTTON,
		    ATTR_ID,this.domId('addcancel')],LABEL_CANCEL)]);
	html = HU.div([ATTR_STYLE,
		       HU.css(CSS_PADDING,HU.px(10),CSS_WIDTH,HU.px(400))],html);
	let dialog = this.addDialog = HU.makeDialog({
	    content:html,
	    anchor:this.getScroller(),
	    title:'Select Entry',
	    header:true,
	    sticky:true,
	    draggable:true,
	    modal:true});
	let menu = jqid(this.domId('addtype'));	

	jqid(this.domId('addcancel')).button().click(()=>{
	    this.addDialog.remove();
	});

	jqid(this.domId('addok')).button().click(()=>{
	    this.addDialog.remove();
	    let what=this.lastWhat=menu.val();
	    what = Utils.convertText(what);
	    let text='';
	    let insert = text=>{
		if(pos) {
		    this.getEditor().session.insert(pos,text);
		}   else {
		    this.insertAtCursor(text);
		}
	    }
	    
	    if(what==what_image) {
		text = "{{image entry=" + entryId+" #caption=\"" + name+"\" #width=75% #screenshot=true bordercolor=\"#ccc\" align=center  }} ";
	    } else  if(what==what_map) {
		text = "{{map entry=" + entryId+" details=true}}";
	    } else  if(what==what_editable_map) {
		text = "{{editable_map entry=" + entryId+" }}";
	    } else  if(what==what_tree) {
		text = "{{tabletree entry=" + entryId+" }}";
	    } else  if(what==what_id) {
		text = entryId;
	    } else  if(what==what_commaid) {
		text = ','+entryId;
	    } else  if(what==what_entry_id) {
		text = " entry=" +entryId+" ";		
	    } else  if(what==what_gallery) {
		text = "{{gallery entry=" + entryId+" }}";
	    } else  if(what==what_import) {
		text = "{{import entry=" + entryId+" showTitle=false}}";		
	    } else  if(what==what_grid) {
		text = "{{grid entry=" + entryId+" }}";			
	    } else if(what==what_thumbnail) {
		getGlobalRamadda().getEntry(entryId,entry=>{
		    let images = entry.getImageProperties();
		    if(images.length==0) {
			alert("No image properties are available");
			return;
		    }


		    let addImage=(image)=>{
			console.log(image.url);
			insert("{{image src=" + HU.quote(image.url) +
			       "\n #caption=" + HU.quote((image.label??'')) +
			       "\n #width=75% #screenshot=true bordercolor=\"#ccc\" align=center  }} ");
		    };
		    

		    if(images.length==1) {
			addImage(images[0]);
			return;
		    }
		    let buttonList =[
			HU.div([ATTR_ACTION,ACTION_OK,
				ATTR_CLASS,HU.classes(CLASS_BUTTON,CLASS_CLICKABLE)],LABEL_OK),
			HU.div([ATTR_ACTION,ACTION_CANCEL,
				ATTR_CLASS,HU.classes(CLASS_BUTTON,CLASS_CLICKABLE)],LABEL_CANCEL)];
		    let html=HU.buttons(buttonList);
		    let imageList = HU.open(TAG_FORM);
		    images.forEach((image,index)=>{
			let i = HU.image(image.url,[ATTR_WIDTH,HU.px(250)]);
			let input = HU.radio('image', 'image', 'imageselect',
					     'true',index==0,HU.attrs(ATTR_INDEX,index));
			imageList+=HU.div([ATTR_CLASS,CLASS_MENU_ITEM],input + SPACE+i);
		    });
		    imageList += HU.close(TAG_FORM);
		    html+=HU.div([ATTR_STYLE,HU.css(CSS_MAX_HEIGHT,HU.px(300),CSS_OVERFLOW_Y,OVERFLOW_AUTO)],
				 imageList);
		    let opts = {anchor:this.toolbar,
				decorate:true,
				title:'Select Image',
				header:true,
				at:POS_LEFT_BOTTOM,
				my:POS_LEFT_TOP,
				content:html,
				draggable:true}
		    let dialog =  HU.makeDialog(opts);		    
		    dialog.find(HU.dotClass(CLASS_CLICKABLE)).button().click(function() {
			if($(this).attr(ATTR_ACTION)==ACTION_OK) {
			    dialog.find('.imageselect').each(function() {
				if(HU.isChecked($(this))) {
				    console.log($(this).attr(ATTR_INDEX));
				    let index = +$(this).attr(ATTR_INDEX);
				    addImage(images[index]);
				};
			    });
			}
			dialog.remove();
		    });
		});
		return;
	    } else if(what==what_wiki_text || what==what_description || what==what_children_ids ||
		      what=='Children Links') {
		let url = HU.url(RamaddaUtils.getUrl('/entry/wikitext'),
				 ARG_ENTRYID,entryId,
				 ARG_RESPONSE,'json');
		if(what==what_description) url=HU.url(url,ATTR_WHAT,'description');
		else if(what==what_children_links) url=HU.url(url,ATTR_WHAT,'children_links');
		else if(what==what_children_ids) url=HU.url(url,ATTR_WHAT,'children_ids');
		
		$.get(url, (data) =>{
		    data = String(data).replace(/^ *<wiki>\s/,'');
		    data=data.replace(/{{description}}/g,'').replace(/{{description +wikify=\"?true\"?}}/g,'');
		    insert(data);
		}).fail(error=>{
		    let message='';
		    if(error.responseJSON) {
			message = error.responseJSON.error;
		    }
		    console.log(url);
		    console.dir(error);
		    alert('An error occurred processing the URL:' + message);
		});
		return;
	    } else if(what==what_link) {
		text = '[[' + entryId +'|' + name+']] ';
	    } else if(what==what_nothing) {
		return;
	    } else {
		if(what.indexOf('${entryid}')>=0) {
		    what =  what.replace(/\${entryid}/g,entryId);
		} 
		text=what.trim();
	    }
	    insert(text);
	});
    },

    clearDragAndDrop:function() {
	if(this.dragMarker)
	    this.getEditor().session.removeMarker(this.dragMarker);
    },

    getDiv:function() {
	return this.myDiv;
    },

    jq:function(suffix) {
	return jqid(this.domId(suffix));
    },

    showMessage:function(msg) {
	this.jq(this.ID_WIKI_MESSAGE).css(CSS_DISPLAY,DISPLAY_BLOCK).html(msg);
    },

    clearMessage:function(msg) {
	this.jq(this.ID_WIKI_MESSAGE).css(CSS_DISPLAY,DISPLAY_NONE);
	this.showingEntryPopup=false;
    },

    getEditor:function() {
	return this.editor;
    },    

    getValue:function() {
	return this.getEditor().getValue();
    },
    setValue:function(text) {
	this.getEditor().setValue(text);
    },    
    
    getBlock:function() {
	return jqid(this.getId()+'_block');
    },

    getScroller:function() {
	return HU.findClass(this.getBlock(),'ace_scroller');
    },
    getSession:function() {
	return this.getEditor().session;
    },
    insertAtCursor:function(value) {
	value = Utils.decodeText(value);    
	//Not sure why we had this here
	//	let sel = this.getEditor().getSelectedText();
	//	if(sel) value = value+'\n' + sel;

	if(this.popupShowing) {
	    let popup = this.jq(this.ID_WIKI_POPUP_EDITOR)[0];
	    if(popup) {
		WikiUtil.insertAtCursor(null,popup , value);
		popup.focus();
		//We do this because the  SF menu stays popped up after clicking so we hide it
		//then after a second we remove the style so subsequent menu clicks will work
		this.jq(this.ID_WIKI_MENUBAR).find(HU.dotClass(CLASS_WIKI_POPUP_MENU_ITEM)).css(CSS_DISPLAY,DISPLAY_NONE);
		setTimeout(()=> {
		    this.jq(this.ID_WIKI_MENUBAR).find(HU.dotClass(CLASS_WIKI_POPUP_MENU_ITEM)).removeAttr(ATTR_STYLE);
		},1000);
		return;
	    }
	}
        let cursor = this.getEditor().getCursorPosition();
        this.getEditor().insert(value);
        this.getEditor().focus();
    },

    insertTags:function(tagOpen, tagClose, sampleText) {
	let selText, isSample = false;
	tagOpen = tagOpen??'';
	tagOpen = Utils.decodeText(tagOpen);
	tagClose = Utils.decodeText(tagClose);
	sampleText = Utils.decodeText(sampleText);    	
	let sel = this.getEditor().getSelectedText();
        let text = tagOpen + (sel?sel+'\n':'') + (tagClose??'') + ' ';
        let cursor = this.getEditor().getCursorPosition();
        this.getEditor().insert(text);
        if (tagOpen.endsWith('\n')) {
            cursor.row++;
            cursor.column = 0;
        } else {
            cursor.column += tagOpen.length;
        }
        this.getEditor().selection.moveTo(cursor.row, cursor.column);
        this.getEditor().focus();
    },

    getTagInfo:function(cursor) {
	let entryId;
	cursor = cursor || this.getEditor().getCursorPosition();
	let index = this.getSession().doc.positionToIndex(cursor);
	let text =this.getEditor().getValue();
	let left = -1;
	let right = -1;
	let gotBracket=false;
	let seenNewLine = false;
	let overToken='';
	let tmp = index;
	let idLeft=-1;
	let idRegExp = /[0-9a-f\-]/;
	while(tmp>=0) {
	    let c = text[tmp];
	    if(!c || !c.match(idRegExp)) break;
	    idLeft=tmp--;
	}
	let idRight=index;
	if(idLeft>=0) {
	    tmp = index+1;
	    while(tmp<text.length) {
		let c = text[tmp];
		if(!c.match(idRegExp)) {
		    break;
		}
		idRight=tmp++;
	    }
	}

	if(idLeft>=0) {
	    let tmp = text.substring(idLeft,idRight+1);
	    if(tmp.match(/[0-9a-f\-]+-[0-9a-f\-]+-[0-9a-f\-]+-[0-9a-f\-]+-[0-9a-f\-]+/)) {
		entryId = tmp;
	    }
	}

	tmp = index;
	while(tmp>=0) {
	    let c = text[tmp];
	    if (c == '{') {
		if(gotBracket) {
		    left = tmp;
		    break;
		}
		gotBracket = true;
		tmp--;
		continue;
	    }
	    gotBracket = false;
	    tmp--;
	}

	if(left>=0) {
	    gotBracket=false;
	    tmp = left;
	    while(tmp<text.length) {
		if (text[tmp] == '}') {
		    if(gotBracket) {
			right = tmp;
			break;
		    }
		    gotBracket = true;
		    tmp++;
		    continue;
		}
		tmp++;
		gotBracket = false;
	    }
	}


	let title = null;
	if(index>=left && index<=right && left>=0 && right>=left) {
	    let chunk = text.substring(left,right+1);
	    let tag;
	    let tmp  = chunk.match(/\{\{ *([^ \n\}]+)/);
	    if(tmp && tmp.length>1)  tag = tmp[1];
	    if(tag) {
		let type='';
		let attrs =  chunk.trim().substring(2);
		let idx1 = attrs.indexOf(' ');
		let idx2 = attrs.indexOf('}}');
		if(idx1!=-1 &&idx1<idx2) attrs = attrs.substring(idx1).trim();
		else attrs = attrs.substring(idx2).trim();
		if(attrs.endsWith('}}')) attrs = attrs.replace(/}}$/,'');
		//		console.log('chunk:' + chunk+': tag:' + tag +' attrs:' + attrs);
		if(tag=='group') {
		    type='group'
		    tag = 'display';
		}  else if(tag.startsWith('display_')) {
		    type = tag.substring(8);
		    tag = 'display';
		} else {
		    tmp = chunk.match(/type *= *\"([^\"]+)\"?/); 
		    if(tmp && tmp.length>1) type=tmp[1];
		}


		let cursorStart  = left;
		/*
		  line 1
		  line {{hello}}
		  there
		**/
		
		let cnt = 0;
		let lines =  this.getSession().doc.getAllLines();
		let lineCnt = 0;
		let row=0;
		let  startRow=-1;
		let  endRow=-1;
		let  startCol=-1;
		let  endCol=-1;				
		//		console.log(left  +' '+ right);
		let startChar = left+1;
		let endChar = right+1;		
		lines.every(line=>{
		    let nextCnt = cnt+line.length+1;
		    if(startRow == -1 && nextCnt>=startChar) {
			startRow=row;
			startCol = startChar-cnt-1;
			//			console.log('start: ' +startRow +' ' + startCol  +' line:' + line);
		    }
		    if(startRow!=-1 && endRow == -1 && nextCnt>=endChar) {
			endRow=row;
			endCol = endChar-cnt;
			//			console.log('end: ' +endRow +' ' + endCol  +' line:' + line);
			return false;
		    }		    
		    row++;
		    cnt=nextCnt;
		    return true;
		});
		
		let range = {start: {row:startRow,column:startCol},
			     end: {row:endRow,column:endCol}
			    }
		let Range = ace.require('ace/range').Range;
		range  = new Range(startRow, startCol, endRow, endCol)
		
		return {
		    range:range,
		    entryId:entryId,
		    tag:tag,
		    type: type,
		    left:left,
		    right:right,
		    chunk:chunk,
		    attrs:attrs
		};
	    }
	}


	let prevIndex=index;
	if(text[prevIndex]=='\n') prevIndex--;
	while(prevIndex>=0 && text[prevIndex]!=='\n') {
	    prevIndex--;
	}

	if(prevIndex<0 && text[prevIndex+1]=='+') {
	    prevIndex=0;
	}
	if(prevIndex>=0) {
	    let substring = text.substring(prevIndex).trim();
	    //Check for the +<tag> 
	    if(substring.startsWith('+') || substring.startsWith(':')) {
		let nlIndex = substring.indexOf('\n');
		if(nlIndex>=0)  substring = substring.substring(0,nlIndex);
		let length = substring.length;
		let attrs = substring.match('[^ ]+([^\n]*)$');
		if(attrs) attrs=attrs[1].trim();
		let match = substring.match('(:|\\+)([^ \n]+)[ \n]');
		if(match) {
		    substring = match[2]
		} 

		if(substring) substring=substring.trim();
		let Range = ace.require('ace/range').Range;
		return {
		    range:new Range(cursor.row, 0,cursor.row,length),
		    tag:substring,
		    type: substring.startsWith(':')?'colon':'plus',
		    attrs:attrs||'',
		};
	    }
	}

	if(entryId) {
	    return {
		entryId:entryId,
	    };
	}

	return null;
    },

    applyTextFromHidden: function() {
	let text = jqid(this.hidden).val();
	if(text)
	    this.editor.setValue(text,-1);
    },
    handleSubmit:function() {
	if(jqid(this.hidden).length==0) {
	    console.log('WikiEdit.handleSubmit: no hidden value');
	    return;
	}
	jqid(this.hidden).val(this.getEditor().getValue());
    },

    doFind:function(s) {
	this.getEditor().execCommand('find');
    },
    doWordcount:function(s) {
	if(s==null)
	    s = this.getEditor().getValue();
	s = s.replace(/<[^>]+>/g,' ').replace(/<\/[^>]>/g,' ').replace(/&nbsp;/g,' ');
	s = Utils.split(s.replace(/[<>\n={}]/g,' '),' ',true,true);
	alert('Approximately ' + s.length +' words');
    },

    doTidy:function() {
	if(!confirm('This will remove blank links and trim each line. Continue?')) return;
	this.doTidyInner();
    },
    doTidyInner:function() {
	let text = this.getValue();
	let tmp = '';
	let append=(line,notTrim)=>{
	    if(notTrim)
		tmp+=line+'\n';
	    else
		tmp+=line.trim()+'\n';

	};
	let lineLength=80;
	let injs = false;
	let indent = 0;
	Utils.split(text,'\n').forEach(line=>{
	    if(line.startsWith('-javascript')) {
		injs = false;
		append(line);
		return;
	    }
	    if(line.startsWith('+javascript')) {
		injs = true;
		append(line);
		return;
	    }
	    if(injs) {
		//A poor man's JS formatting
		let _line = line.trim();
		let tabs ='';
		let checkIndent = true;
		if(_line.match(/\}+\);?/) || _line.match(/\} *,/)) {
		    indent--;
		    checkIndent = false;
		}
		if(indent<0) indent=0;
		new Array(indent).fill(0).forEach(v=>{tabs+='\t'});
		tmp+=tabs+_line+'\n';
		if(_line.startsWith('//') || !checkIndent) {
		    return;
		}

		if(_line.endsWith('{')) {
		    indent++;
		} else if(_line.endsWith('}') ||
			  _line.endsWith('});') ||
			  _line.endsWith('});')) {
		    indent--;
		}
		return;
	    }

	    let _line = line.trim();
	    if(_line.length==0) {
		return;
	    }
	    if(line.length<lineLength) {
		append(line);
		return;
	    }
	    if(line.startsWith(':')) {
		append(line);
		return;
	    }
	    line = _line;
	    while(line.length>lineLength) {
		let prefix  = line.substring(0,lineLength);
		let suffix = line.substring(lineLength);		
		let idx = suffix.indexOf(' ');
		if(idx<0) {
		    append(line);
		    line='';
		    break;
		}
		append(prefix + suffix.substring(0,idx));
		line = suffix.substring(idx);
	    }
	    if(line!='')  append(line);
	});
	this.setValue(tmp);
    },

    doLlm:function() {
	if(!this.addedLlmListener) {
	    this.editor.getSession().selection.on('changeSelection', ()=> {
		let text = this.getEditor().getSelectedText();
		if(Utils.stringDefined(text) && !this.llmReplacing) {
		    this.jq(this.ID_LLM_INPUT).val(text);
		}
	    });
	}
	

	let llmText = this.getEditor().getSelectedText()??'';
	let options = [{value:'',label:'Select prompt'}];
	//Some of these prompts are from https://github.com/f/awesome-chatgpt-prompts
	let prompts =
	    [{label:'Rewrite for college reader',
	      prompt:'Rewrite the following text for a college educated reader:'},
	     {label:'Rewrite for 5th grader',
	      prompt:'Rewrite the following text for a 5th grade reader:'},
	     'Can you give a short description of the below topic:',
	     'Write a comprehensive guide for the below topic:', 
	     'Write a blog post on the below topic:',
	     {label:'Make a lesson plan for the below topic',prompt:'I need help developing a lesson plan on the below topic for college studentss. The topic is:'},

	     {label:'Check spelling',prompt:'List all of the words in the following text that are misspelled:'},
	     {label:'Translate to English',
	      prompt:'I want you to act as an English translator, spelling corrector and improver. I will speak to you in any language and you will detect the language, translate it and answer in the corrected and improved version of my text, in English. I want you to replace my simplified A0-level words and sentences with more beautiful and elegant, upper level English words and sentences. Keep the meaning same, but make them more literary. I want you to only reply the correction, the improvements and nothing else, do not write explanations.'},

	     {label:'Translate to Spanish',
	      prompt:'I want you to act as an Spanish translator, spelling corrector and improver. I will speak to you in English and you will  translate it to Spanish and answer in the corrected and improved version of my text, in Spanish. I want you to only reply the correction, the improvements and nothing else, do not write explanations.'},
	     

	     {label:'Translate to French',
	      prompt:'I want you to act as an French translator, spelling corrector and improver. I will speak to you in English and you will  translate it to French and answer in the corrected and improved version of my text, in French. I want you to only reply the correction, the improvements and nothing else, do not write explanations.'},
	     
	    ];
	prompts.forEach((prompt,idx)=>{
	    if(prompt.label) {
		options.push({value:idx,label:prompt.label});
	    } else {
		options.push({value:idx,label:prompt});
	    }		
	});
	let promptMenuContainerId = HU.getUniqueId();
	/*
	  todo: maybe add a menu of common prompts?
	*/
	let html= 
	    HU.formTable() +
	    HU.formEntryLabel('Prompt',
			      HU.div([ATTR_ID,promptMenuContainerId]))+
	    HU.formEntry('','Or enter prompt:') +
	    HU.formEntryLabel('Prompt prefix',
			      HU.textarea('',this.lastPromptPrefix??'',
					  [ATTR_CLASS,'wiki-llm-input',
					   ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(500)),
					   ATTR_ID,this.domId(ID_LLM_PROMPT_PREFIX),
					   ATTR_ROWS,3])) +
	    HU.formTableClose();
	let textAreaStyle = HU.css(CSS_BORDER,CSS_BASIC_BORDER,CSS_PADDING,HU.px(4),
				   CSS_MARGIN,HU.px(4),CSS_FONT_STYLE,FONT_ITALIC);
	html+=HU.textarea('',llmText,[ATTR_PLACEHOLDER,'Enter input or select text in editor',
				      ATTR_ID,this.domId(this.ID_LLM_INPUT),
				      ATTR_ROWS,6,
				      ATTR_COLS,80,
				      ATTR_STYLE,textAreaStyle]);

	html+=   HU.formTable() +
	    HU.formEntryLabel('Prompt suffix',
			      HU.input('',this.lastPromptSuffix??'',
				       [ATTR_CLASS,'wiki-llm-input',
					ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(500)),
					ATTR_ID,this.domId(ID_LLM_PROMPT_SUFFIX)])) +
	    HU.formTableClose();	    

	html+=HU.span([ATTR_ID,this.domId('llm-call')],'Evaluate');	    
	html+=HU.div([ATTR_STYLE,HU.css(CSS_POSITION,POSITION_RELATIVE)],
		     HU.textarea('','',
				 [ATTR_PLACEHOLDER,'Results',
				  ATTR_ID,this.domId('rewrite-results'),
				  ATTR_ROWS,6,
				  ATTR_COLS,80,
				  ATTR_STYLE,textAreaStyle])+
		     HU.div([ATTR_STYLE,
			     HU.css(CSS_DISPLAY,DISPLAY_NONE,
				    CSS_POSITION,POSITION_ABSOLUTE,
				    CSS_TOP, HU.perc(50),
				    CSS_LEFT,HU.perc(50),
				    '-ms-transform',   HU.translate('-50%', '-50%'),
				    CSS_TRANSFORM, HU.translate('-50%', '-50%')),
			     ATTR_ID,this.domId(ID_LLM_LOADING)],
			    HU.image(RamaddaUtil.getCdnUrl('/icons/mapprogress.gif'),
				     [ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(100))])));

	html += HU.buttons([HU.span([ATTR_CLASS,CLASS_DIALOG_BUTTON,'replace','true'],'Replace'),
			    HU.span([ATTR_CLASS,CLASS_DIALOG_BUTTON,'append','true'],'Append'),
			    HU.span([ATTR_CLASS,CLASS_DIALOG_BUTTON,
				     ATTR_CANCEL,true,
				     ATTR_ID,this.domId(ID_CANCEL)],LABEL_CANCEL)]);
	html = HU.div([ATTR_CLASS,CLASS_DIALOG],html);

	let dialog = this.llmDialog = HU.makeDialog({content:html,
						     anchor:this.getScroller(),
						     my: POS_LEFT_BOTTOM,     
						     at: 'left+200' +' top-50',
						     title:'LLM',
						     header:true,
						     sticky:true,
						     draggable:true,
						     modal:false});	


	let call = (prompt) =>{
	    llmText = this.jq(this.ID_LLM_INPUT).val()??'';
	    this.jq(ID_LLM_LOADING).show();
	    let url = RamaddaUtils.getUrl('/llm/rewrite');
	    let args = {usegpt4:true,
			text:llmText};
	    if(prompt) {
		args.promptprefix = prompt;
	    } else {
		args.promptprefix=this.lastPromptPrefix=this.jq(ID_LLM_PROMPT_PREFIX).val();
		args.promptsuffix=this.lastPromptSuffix=this.jq(ID_LLM_PROMPT_SUFFIX).val();
	    }
	    $.post(url,args,
		   data=>{
		       _this.jq(ID_LLM_LOADING).hide();
		       if(!Utils.stringDefined(data.result)) {
			   alert('No result');
			   return;
		       }
		       let result = data.result.trim();
		       this.jq('rewrite-results').val(result);
		   }).fail(data=>{
		       _this.jq(ID_LLM_LOADING).hide();
		       alert('Rewrite failed');
		   });
	}
	let makePromptMenu = () =>{
	    let promptMenu = HU.select('',[ATTR_ID, this.domId('llmprompts')],options);
	    jqid(promptMenuContainerId).html(promptMenu);
	    this.jq('llmprompts').change(function() {
		let idx = $(this).val();
		let prompt = prompts[idx];
		if(!prompt) {
		    return;
		}
		let val = prompt.prompt ?? prompt;
		if(!Utils.stringDefined(val)) {
		    return;
		}
		call(val);
		$(this).val('');
	    });
	}

	makePromptMenu();


	dialog.find(HU.dotClass('wiki-llm-input')).keypress(function(e){
	    if(e.keyCode == 13) {
		call();
	    }
	});
	this.jq('llm-call').button().click(()=>{
	    call();
	});
	let _this = this;
	dialog.find(HU.dotClass(CLASS_DIALOG_BUTTON)).button().click(function() {
	    _this.llmReplacing = true;	    
	    if ($(this).attr(ATTR_CANCEL)) {
		dialog.remove();
		return;
	    }
	    let val = _this.jq('rewrite-results').val();
	    if(!val) return;
	    if($(this).attr('replace')) {
		_this.getEditor().session.replace(_this.getEditor().selection.getRange(), val);
	    } else if ($(this).attr('append')) {
		_this.getEditor().session.insert(_this.getEditor().getCursorPosition(), val);
	    } else {
		dialog.remove();
	    }
	    _this.llmReplacing = false;	    
	});

	


    },    

    doColor: function (event) {
	let html = HU.tag(TAG_INPUT,[ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(100),CSS_HEIGHT,HU.px(100)),
				     ATTR_TYPE,'color',
				     ATTR_ID,this.domId('color_picker')]);
	html+= HU.div([ATTR_CLASS,CLASS_BUTTONS],
		      HU.span([ATTR_ID,this.domId('color_apply')],LABEL_APPLY) + SPACE1 +
		      HU.span([ATTR_ID,this.domId('color_ok')],LABEL_OK) + SPACE1 +
		      HU.span([ATTR_ID,this.domId('color_cancel')],LABEL_CANCEL));

	html = HU.div([ATTR_CLASS,CLASS_DIALOG],html);
	if(this.colorDialog) {
	    this.colorDialog.remove();
	}
	this.colorDialog = HU.makeDialog({content:html,anchor:this.getDiv(),
					  my: POS_LEFT_BOTTOM,     
					  at: "left+200" +" top-50",
					  title:"Select Color",
					  header:true,
					  sticky:true,
					  draggable:true,
					  modal:false});	
	let picker = this.jq('color_picker');
	let close = () =>{
	    picker.attr(ATTR_TYPE,'text').attr(ATTR_TYPE,'color');
	    picker.remove();
	    if(this.colorMarker)    this.editor.session.removeMarker(this.colorMarker);
	    this.colorDialog.remove();
	    this.colorDialog = null;
	};
	let apply = () =>{
            let pos = this.getEditor().getCursorPosition();
	    let val = picker.val();
	    this.insertAtCursor(val);
	    let Range = ace.require('ace/range').Range;
	    let range =new Range(pos.row, pos.column, pos.row, pos.column+val.length);
	    if(this.colorMarker)    this.editor.session.removeMarker(this.colorMarker);
	    //	    this.colorMarker = this.getEditor().session.addMarker(range, "ace_selected", "text", false);
	};
	this.jq('color_apply').button().click(()=>{
	    apply();
	});
	this.jq('color_ok').button().click(()=>{
	    apply();
	    close();
	});
	this.jq('color_cancel').button().click(()=>{
	    close();
	});	
	setTimeout(()=>{
	    picker.trigger('click');
	});
    },

    doPreview:async function (entry,  inPlace) {
	let id = this.getId();
	let area = jqid(id);
	if(!inPlace) {
	    //the left is set to 100px
	    let width =$(window).width()-200;
	    jqid(this.domId(this.ID_WIKI_PREVIEW)).remove();
	    $(HU.div([ID, this.domId(this.ID_WIKI_PREVIEW), ATTR_CLASS,"wiki-editor-preview"],"")).appendTo(this.getBlock());
	    let preview = jqid(this.domId(this.ID_WIKI_PREVIEW));
	    preview.css(CSS_WIDTH,HU.px(width));
	    this.previewShown = true;
	}
	let wikiCallback = (html,status,xhr) =>{
	    html = Utils.convertText(html);
	    let _this = this;
	    if(inPlace) {
		this.jq(this.ID_WIKI_PREVIEW_INNER).html(html);
	    } else {
		let close  = HU.span([ATTR_CLASS, HU.classes(CLASS_BUTTON, CLASS_CLICKABLE),
				      ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_CLOSE)],
				     "Close");
		let left = Utils.join([
		    close,
		    HU.span([ATTR_CLASS, CLASS_CLICKABLE,
			     ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_OPEN)],
			    HU.getIconImage('fa-sync',[ATTR_TITLE,'Preview Again'])),
		    HU.checkbox('',[ATTR_TITLE,'Live Preview',
				    ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_LIVE)],this.previewLive,'Live')+SPACE4,
		    HU.span([ATTR_CLASS, CLASS_CLICKABLE,
			     ATTR_TITLE,'Word count',
			     ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_WORDCOUNT)],
			    HU.getIconImage('fa-calculator')),

		    /*
		      HU.span([ATTR_CLASS, CLASS_CLICKABLE,ATTR_TITLE,'Copy',
		      ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_COPY)], HU.getIconImage('fa-copy')),
		      HU.span([ATTR_CLASS, CLASS_CLICKABLE,ATTR_TITLE,'Download',
		      ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_DOWNLOAD)], HU.getIconImage('fa-download')),
		    */
		],SPACE2);

		let right  = HU.span([ATTR_CLASS, CLASS_CLICKABLE,
				      ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_CLOSE)],
				     HU.getIconImage('fa-window-close',[ATTR_TITLE,'Close Preview']));

		right="";
		let bar = HU.div([ATTR_CLASS,CLASS_MENUBAR,
				  ATTR_STYLE,HU.css(CSS_PADDING,HU.px(5),CSS_WIDTH,HU.perc(100),
						    CSS_BORDER,CSS_BASIC_BORDER)],
				 HU.leftRight(left,right));

		html = HU.div([ATTR_ID,this.domId(this.ID_WIKI_PREVIEW_INNER),
			       ATTR_CLASS,'wiki-editor-preview-inner'], html);
		html = bar + html;
		let preview = jqid(this.domId(this.ID_WIKI_PREVIEW));
		try {
		    preview.html(html).show();
		} catch(err) {
		    preview.html(HU.getErrorDialog("An error occurred:" + err));
		}


		preview.draggable();
		preview.resizable({handles: 'ne,nw'});	    
		this.jq(this.ID_WIKI_PREVIEW_WORDCOUNT).click(function() {
		    _this.doWordcount(_this.jq(_this.ID_WIKI_PREVIEW_INNER).html());
		});

		this.jq(this.ID_WIKI_PREVIEW_COPY).click(function() {
		    let s = _this.jq(_this.ID_WIKI_PREVIEW_INNER).html();
		    Utils.copyToClipboard(s);
		    alert("Text is copied to clipboard");
		});
		this.jq(this.ID_WIKI_PREVIEW_DOWNLOAD).click(function() {
		    let s = _this.jq(_this.ID_WIKI_PREVIEW_INNER).html();
		    Utils.makeDownloadFile('preview.html',s);
		});				
		this.jq(this.ID_WIKI_PREVIEW_LIVE).click(function() {
		    _this.previewLive = HU.isChecked($(this));
		});
		this.jq(this.ID_WIKI_PREVIEW_OPEN).click(() =>{
		    this.doPreview(entry,true);
		});
		jqid(this.domId(this.ID_WIKI_PREVIEW_CLOSE)).button().click(() =>{
		    this.previewShown = false;
		    jqid(this.domId(this.ID_WIKI_PREVIEW)).hide();
		});		
	    }
	}
	let wikiError = (html,status,xhr) =>{
	    console.log("error fetching preview:" + html);
	};
	let text = this.getValue();
	let url = RamaddaUtil.getUrl("/wikify");
	try {
	    //Don't ask - this odd duck character (from Windows) breaks the btoa
	    //	    text = text.replace(/’/g,"'");
	    //	    text  = 'base64:' +  window.btoa(text);

	    //clean  up the text code points
	    text = 'base64:' + Utils.utf8ToB64(text);
	} catch(err) {
	    alert('some error occurred converting the text: '+ err);
	    console.log(text);
	    return
	}	    
	$.post(url,{
	    doImports:"false",
	    entryid:entry,
	    wikitext:text},
	       wikiCallback).fail(wikiError);
    },

    getAttributeBlocks:function(tagInfo, forPopup, finalCallback) {
	let _this = this;
	if(!tagInfo) {
	    return null;
	}

	let { attrs, title, display,help }  = this.getDisplayAttributes(tagInfo);
	if(help) help =  RamaddaUtils.getUrl(help);
	let callback =a => {
	    this.getAttributeBlocks(tagInfo, forPopup, finalCallback);
	};

	let wikiAttrs = this.getWikiAttributes(tagInfo,callback);

	//Callback later
	if(wikiAttrs===false) return false;
	if(wikiAttrs) {
	    attrs = Utils.mergeLists(attrs, wikiAttrs);
	}
	if(!attrs) return null;
	let blocks  = getWikiEditorMenuBlocks(attrs,forPopup,this.getId());
	let ctItems =  Utils.getColorTablePopup({itemize:false,showToggle:false,clazz:''});
	let popupColorTable=(dialog,source,block)=>{
	    let contents = block.items;
	    contents = HU.div([ATTR_CLASS,'wiki-editor-popup-items wiki-editor-popup-colortable'],contents);
	    let guid = HU.getUniqueId('find');
	    contents = HU.center(HU.div([ATTR_ID,guid,
					 ATTR_STYLE,HU.css(CSS_MIN_WIDTH,HU.px(400),
							   CSS_MARGIN,HU.px(5))])) + contents;
	    let ctDialog = HU.makeDialog({content:contents,
					  anchor:$(window),
					  xhidePopup:false,
					  my: POS_RIGHT_TOP,
					  at: 'left+' +event.x +' top+' + (event.y),
					  title:'Color Tables',
					  header:true,sticky:false,
					  draggable:true,modal:false});	
	    HU.initPageSearch(HU.dotClass(CLASS_COLORTABLE_SELECT),
			      HU.dotClass(CLASS_COLORTABLE_CATEGORY),
			      'Find colortable',false,{target:jqid(guid)});

	    ctDialog.find(HU.dotClass(CLASS_COLORTABLE_SELECT)).click(function() {
		let colorTable =$(this).attr(ATTR_COLORTABLE);
                WikiUtil.insertText(_this.getId()," colorTable=" + colorTable);
		ctDialog.remove();
	    });
	}
	
	if(tagInfo.tag=='display') {	
	    //a hack for the search display
	    if(tagInfo.type!='search' && tagInfo.type!='simplesearch') {
		blocks.push({title:"Color table",items:ctItems,callback:popupColorTable});
	    }
	}


	if(!title) {
	    title = null;
	    if(this.wikiAttributesFromServer &&
	       this.wikiAttributesFromServer[tagInfo.tag] &&
	       this.wikiAttributesFromServer[tagInfo.tag][0]) {
		title = this.wikiAttributesFromServer[tagInfo.tag][0].label;
	    }
	    
	    if(!title)   {
		title = Utils.makeLabel(tagInfo.tag) +" Properties";
	    }
	}
	
	let r = {blocks:blocks, title:title,display:display,help:help};
	if(finalCallback) finalCallback(r);
	return r;
    },


    handleEntriesPopup:function(ids,id,prefix) {
	this.getEntryNames(ids,(data)=>{
	    if(data.length==0) {
		jqid(id).html('No entries found');
		return;
	    }
	    if(data.length) {
		let html = prefix??'';
		data.forEach(d=>{
		    html+=(d.icon?HU.getIconImage(d.icon,[ATTR_WIDTH,HU.px(24)])+HU.space(1):'')+
			HU.href(HU.url(RamaddaUtil.getUrl(URL_ENTRY_SHOW),ARG_ENTRYID,d.id),
				d.name,[ATTR_TITLE,d.id,ATTR_TARGET,'_entries'])+HU.br();
		});
		jqid(id).html(html);
	    }
	},true);
    },


    handlePopupOn:function(event, tagInfo,plus) {
	let _this= this;
	let tag = tagInfo.tag;
	let props = 	this.oneLiners[tag];
	if(!props) {
	    tag = tag.replace(/-.*/,'');
	    props = this.oneLiners[tag];
	}
	if(!props) return;
	let attributes;
	let title;
	if(Array.isArray(props)) {
	    attributes=props;
	}  else {
	    attributes = props.attributes;
	    title = props.title;
	}
	if(!attributes) return;
	if(!title)
	    title = Utils.makeLabel(tagInfo.tag);
	if(this.tagDialog) {
	    this.tagDialog.remove();
	}
	let menu = '';
	attributes.forEach((attr,idx)=>{
	    let label;
	    if((typeof attr)=='string') {
		label = attr;
	    } else {
		label = attr.label??attr.p;
	    }
	    menu+=HU.div([ATTR_INDEX,idx,
			  ATTR_CLASS,HU.classes(CLASS_CLICKABLE,CLASS_HOVERABLE,CLASS_MENU_ITEM)],label);
	});
	let dialog = this.tagDialog =
	    HU.makeDialog({content:menu,
			   anchor:$(window),
			   my: POS_LEFT_TOP,
			   at: 'left+' +event.x +' top+' + (event.y),
			   title:title+' Properties',
			   header:true,
			   sticky:true,
			   draggable:true,
			   modal:false});	

	dialog.find(HU.dotClass(CLASS_CLICKABLE)).click(function() {
	    let attr=	attributes[+$(this).attr(ATTR_INDEX)];
	    if(!attr) return;
	    let value;
	    if((typeof attr)=='string') {
		value=attr;
	    } else {
		value=attr.p;
	    }
	    WikiUtil.insertText(_this.id,' '+value+' ');
	    dialog.remove();
	    _this.tagDialog =null;
	    
	});
    },

    handlePopupMenu:function(event, result) {
	let tagInfo = this.getTagInfo();
	if(!tagInfo) {
	    return;
	}


	if(tagInfo.type=='plus'|| tagInfo.type=='colon') {
	    this.handlePopupOn(event,tagInfo,tagInfo.type=='plus');
	    return;
	}

	if(!tagInfo.chunk) {
	    return
	}


	if(!result) {
	    this.getAttributeBlocks(tagInfo,true, (r)=>{
		this.handlePopupMenu(event,r);
	    });
	    return;
	}

	let blocks = result.blocks;
	let title = result.title;
	let display = result.display;
	let help = result.help;
	if(blocks.length==0) return;
	let menu =  HU.open(TAG_DIV,[ATTR_CLASS,'wiki-editor-popup',
				     ATTR_STYLE,HU.css(CSS_MIN_WIDTH,HU.px(400),CSS_MAX_WIDTH,HU.px(600))]);
	if(!title) {
	    title = Utils.makeLabel(tagInfo.tag) +' Properties';
	}
	let search =  HU.span([ATTR_ID,this.domId(ID_SEARCH_ATTRIBUTES),
			       ATTR_CLASS,HU.classes('wiki-popup-menu-header',CLASS_CLICKABLE),
			       ATTR_TITLE,'Search attributes'],
			      HU.getIconImage(ICON_SEARCH));
	let edit =  HU.span([ATTR_ID,this.domId('edittag'),
			     ATTR_CLASS,HU.classes('wiki-popup-menu-header',CLASS_CLICKABLE),
			     ATTR_TITLE,'Edit tag'],
			    HU.getIconImage('fas fa-edit'));
	
	let header = search+'' + edit +' '  +title;
	if(help)
	    header += SPACE2 +HU.href(help,HU.getIconImage(icon_help),[ATTR_TARGET,'_ramaddahelp']);
	header = HU.div([ATTR_CLASS,'wiki-editor-popup-heading'], header);
	menu+=header;
	menu+=HU.thinLine();
	menu+=HU.vspace(HU.em(0.5));
	menu+=HU.open(TAG_DIV,[ATTR_STYLE,HU.css(CSS_MARGIN,HU.px(5))]);
	let ids = this.extractEntryIds(tagInfo.chunk);
	if(ids.length) {
	    let id = Utils.getUniqueId('entrieslist');
	    let toggle = HU.toggleBlock('Entries',
					HU.div([ATTR_ID,id,ATTR_CLASS,'wiki-editor-popup-items'],'Loading ...'),
					false,{imgopen:'fas fa-bars',imgclosed:'fas fa-bars'});
	    menu+=toggle;
	    this.handleEntriesPopup(ids,id);
	}	

	let blockMap = {};
	let blockCnt = 0;
	let menuPrefix =       HU.getIconImage('fas fa-bars') +SPACE;
	Utils.splitList(blocks,3).forEach(blocks=>{
	    menu += HU.open(TAG_DIV,[ATTR_CLASS,'wiki-editor-popup-section']);
	    blocks.forEach(block=>{
		blockCnt++;
		blockMap[blockCnt] = block;
		if(typeof block=='string') {
		    menu+=block;
		    return;
		}
		let title = block.title;
		if(block.callback) {
		    title = menuPrefix+title;
		    title = HU.div(['data-block',blockCnt,
				    ATTR_CLASS,HU.classes(CLASS_HOVERABLE,'ramadda-block-link',
							  CLASS_CLICKABLE,CLASS_WIKI_POPUP_HEADER)], title)

		    menu +=title;
		    return;
		}
		title = HU.div(['data-block',blockCnt,
				ATTR_CLASS,
				HU.classes(CLASS_CLICKABLE,CLASS_HOVERABLE,CLASS_WIKI_POPUP_HEADER)],
			       menuPrefix+title)

		let contents  = block.items.join('');
		contents = HU.div([ATTR_CLASS,'wiki-editor-popup-items'],contents);
		menu+=title;
		//		menu +=HU.toggleBlock(title, contents);
	    });
	    menu += HU.close(TAG_DIV);
	});
	menu += HU.close(TAG_DIV,TAG_DIV);
	if(this.tagDialog) {
	    this.tagDialog.remove();
	}
	let dialog = this.tagDialog =
	    HU.makeDialog({content:menu,
			   anchor:$(window),
			   my: POS_LEFT_TOP,
			   at: 'left+' +event.x +' top+' + (event.y),
			   title:title,
			   header:true,
			   sticky:true,
			   draggable:true,
			   modal:false});	
	dialog.find(HU.dotClass(CLASS_WIKI_POPUP_HEADER)).click(function() {
	    let block = blockMap[$(this).attr('data-block')];
	    if(!block) {
		alert('Could not find block');
		return;
	    }
	    if(block.callback) return;
	    let contents  = block.items.join('');
	    contents = HU.div([ATTR_CLASS,'wiki-editor-popup-items'],contents);
	    let popup = HU.makeDialog({content:contents,anchor:$(this),
				       hidePopup:false,
				       my: POS_LEFT_TOP,
				       at: POS_LEFT_BOTTOM});
	    setTimeout(()=>{
		let handler  = () =>{popup.hide();$(document).off('click',handler);};
		$(document).on("click", handler);
	    },1);
	});
	HU.findClass(dialog,'ramadda-block-link').click(function() {
	    let block = blockMap[$(this).attr('data-block')];
	    if(!block) {
		alert('Could not find block');
		return;
	    }
	    block.callback(dialog, $(this),block);
	});
	//	HU.setPopupObject(dialog);

	jqid(this.domId('edittag')).click(()=>{
	    dialog.remove();
	    this.showTagEdit(tagInfo,result);
	});

	jqid(this.domId(ID_SEARCH_ATTRIBUTES)).click(()=>{
	    this.makeSearchAttributesDialog(dialog,blocks,false,title);
	    dialog.remove();
	});


    },

    handleMouseUp:function(e,result,doubleClick,doPopup) {
	let _this = this;
	let position = this.getEditor().renderer.screenToTextCoordinates(e.x, e.y);
	if(!position) return;
	let tagInfo = this.getTagInfo(position);
	if(!tagInfo) return;
	doPopup = doPopup || this.editMode || doubleClick;
	this.setEditMode(false);
	if(!doPopup) {
	    if(tagInfo.entryId) {
		if(e.shiftKey)  {
		    let url = RamaddaUtils.getEntryUrl(tagInfo.entryId);
		    window.open(url,'_blank');
		} else {
		    this.showEntryPopup(tagInfo.entryId);
		}
	    }
	    return;
	}

	if(!result) {
	    this.getAttributeBlocks(tagInfo,false, r=>{
		this.handleMouseUp(e,r,doubleClick,true);
	    });
	    return
	}
	this.showTagEdit(tagInfo,result);
    },
    showTagEdit:function(tagInfo,result) {
	let _this = this;
	//xxxx
	let blocks = result.blocks;
	let title = result.title;
	let display = result.display;
	//	let attrs = Utils.parseAttributes(tagInfo.attrs||"");
	let contents = tagInfo.attrs;

	let prefix = tagInfo.type?? tagInfo.tag;
	let id = this.domId(this.ID_WIKI_MENUBAR);
	let menubar = getWikiEditorMenuBar(blocks,id, prefix);
	let width =$(window).width()-100;
	let html = HU.div([ATTR_ID,this.domId('wiki-editor-popup'),
			   ATTR_CLASS,'wiki-editor-editor'],
			  menubar +
			  HU.textarea('',contents,['spellcheck','false',
						   ATTR_STYLE,HU.css(CSS_MAX_WIDTH,HU.perc(100),
								     CSS_WIDTH,HU.px(width),
								     CSS_HEIGHT,HU.px(300)),
						   ATTR_ID,this.domId(this.ID_WIKI_POPUP_EDITOR)]) + HU.br() +
			  HU.div([ATTR_STYLE, HU.css(CSS_TEXT_ALIGN,ALIGN_CENTER,
						     CSS_PADDING,HU.px(4))],
				 HU.span([ATTR_TITLE,'Tidy the text',
					  ATTR_ID,this.domId(this.ID_WIKI_POPUP_TIDY)],
					 HU.getIconImage('fas fa-broom')) + SPACE1 +
				 HU.span([ATTR_TITLE,'Compact the text',
					  ATTR_ID,this.domId(this.ID_WIKI_POPUP_COMPACT)],
					 HU.getIconImage('fas fa-snowplow')) + SPACE1 +
				 HU.span([ATTR_ID,this.domId(this.ID_WIKI_POPUP_OK)],LABEL_OK) + SPACE1 +
				 HU.span([ATTR_ID,this.domId(this.ID_WIKI_POPUP_CANCEL)],LABEL_CANCEL)));

	let dialog = HU.makeDialog({
	    content:html,
	    anchor:this.getScroller(),
	    title:title,
	    header:true,
	    sticky:true,
	    draggable:true,
	    modalContentsCss:HU.css(CSS_LEFT,HU.px(50))});
	jqid(ID_SEARCH_ATTRIBUTES).click(function(){
	    _this.makeSearchAttributesDialog($(this),blocks,true);
	});

	this.popupShowing = true;
	this.jq(this.ID_WIKI_POPUP_EDITOR).focus();

	this.jq(this.ID_WIKI_POPUP_CANCEL).button().click(()=>{
	    this.popupShowing = false;
	    dialog.remove();
	});

	let tidyfunc =tidy=>{
	    let val = this.jq(this.ID_WIKI_POPUP_EDITOR).val().trim();
	    let attrs = Utils.parseAttributesAsList(val);
	    let nval = '';
	    let cnt = 0;
	    for(let i=0;i<attrs.length;i+=2) {
		let v =  attrs[i+1];
		if(v!=null && (v.indexOf(',')>=0 || v.indexOf(' ')>=0 || v.indexOf('\n')>=0 || v=='')) v = '\"'  + v +'\"';
		nval+=attrs[i] +'=' +v;
		if(tidy) {
		    nval+='\n';
		}  else {
		    cnt++;		
		    if(cnt>4) {
			cnt=0
			nval+='\n';
		    } else {
			nval+='  ';
		    }
		}
	    }
	    this.jq(this.ID_WIKI_POPUP_EDITOR).val(nval);	    
	}
	this.jq(this.ID_WIKI_POPUP_TIDY).button().click(()=>{
	    tidyfunc(true);
	});

	this.jq(this.ID_WIKI_POPUP_COMPACT).button().click(()=>{
	    tidyfunc(false);
	});
	

	this.jq(this.ID_WIKI_POPUP_OK).button().click(()=>{
	    let val = this.jq(this.ID_WIKI_POPUP_EDITOR).val();
	    let tag =  tagInfo.tag;
	    //A hack
	    if(tag == 'display') {
		if(tagInfo.type == 'group') tag  = 'group';
		else if(tagInfo.type !='') tag = 'display_' + tagInfo.type;
	    }
	    let text;
	    if(tagInfo.type=='plus') {
		val  = val.replace(/\n/g,' ');
		text = '+' +tag +' ' + val +' ';
	    } else {
		text = '{{' +tag +' ' + val +'}}';
	    }
	    this.popupShowing = false;
	    dialog.remove();
	    this.getSession().replace(tagInfo.range, text);
	});	    
    },
    makeSearchAttributesDialog:function(anchor,blocks,modal,title) {
	let _this = this;
	let all = "";
	blocks.forEach((block,idx)=>{
	    if(typeof block=="string") {
		return;
	    }
	    if(block.title=='Color table') return;
	    let title = block.title;
	    all+=HU.div([ATTR_CLASS,'wiki-searchheader','data-block-index',block.index],
			HU.b(title));
	    all+=HU.open(TAG_DIV,[ATTR_CLASS,'wiki-search-items']);
	    let items = Utils.join(block.items," ");
	    items = items.replace(/<div/g,'<span').replace(/\/div>/g,'/span>');		
	    all+=items;
	    all+=HU.close(TAG_DIV);
	});
	let top = HU.input('','',[ATTR_PLACEHOLDER,'Search - string 1,string 2',
				  ATTR_ID,_this.domId('allsearch'),ATTR_WIDTH,10]) +
	    SPACE + HU.checkbox('',[ATTR_ID,_this.domId('searchshowall')],false,'Show descriptions');

	top = 	HU.div([ATTR_STYLE,
			HU.css(CSS_PADDING,HU.px(5),
			       CSS_BORDER_BOTTOM,CSS_BASIC_BORDER)], top);
	all  = HU.div([ATTR_STYLE,
		       HU.css(CSS_MARGIN,HU.px(5))],all);
	all  = top +
	    HU.div([ATTR_ID,_this.domId('allsearch_corpus'),
		    ATTR_CLASS,'wikieditor-menu-popup',
		    ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(500),
				      CSS_MAX_HEIGHT,HU.px(400),
				      CSS_OVERFLOW_Y,OVERFLOW_AUTO)], all);


	let dialog = HU.makeDialog({
	    content:all,
	    anchor:anchor,
	    title:title??'Properties',
	    header:true,
	    sticky:true,
	    draggable:true});


	let commands = jqid(_this.domId('allsearch_corpus')).find(TAG_SPAN);
	let headers = jqid(_this.domId('allsearch_corpus')).find(HU.dotClass('wiki-searchheader'));
	

	_this.jq('searchshowall').change(function() {
	    if (HU.isChecked($(this))) {
		commands.each(function(){
		    let span = $(this);
		    let title  = span.attr(ATTR_TITLE);
		    if(!Utils.stringDefined(title)) return;
		    let a = span.find(TAG_A);
		    if(a.length>0) {
			span = a;
		    }
		    let orig = span.attr('origtext');
		    if(!Utils.stringDefined(orig)) {
			orig = span.html();
			span.attr('origtext',orig);
		    }
		    span.html(orig  +' - ' +
			      HU.span([ATTR_STYLE,HU.css(CSS_FONT_SIZE,HU.perc(70),
							 CSS_FONT_STYLE,FONT_ITALIC)],title));
		});
	    } else {
		commands.each(function(){
		    let span = $(this);
		    let a = span.find(TAG_A);
		    if(a.length>0) {
			span = a;
		    }
		    let orig = span.attr('origtext');
		    if(orig)
			span.html(orig);
		});
	    }
	});
	


	jqid(_this.domId('allsearch')).focus();
	jqid(_this.domId('allsearch')).keyup(function(event) {
	    let text = $(this).val().trim().toLowerCase();
	    let seen = {};
	    if(text=='') text=[];
	    else text = Utils.split(text,',',true,true);
	    commands.each(function() {
		if(text.length==0) {
		    $(this).show();
		} else {
		    let corpus = $(this).attr(ATTR_DATA_CORPUS);
		    if(!corpus) return;
		    corpus =  corpus.toLowerCase();
		    let ok = true;
		    text.every(t=>{
			if(corpus.indexOf(t)<0) {
			    ok = false;
			    try {
				if(corpus.match(t)) ok = true;
			    } catch(err) {
			    }


			} 
			return ok;
		    });


		    if(ok) {
			$(this).show();
			seen[$(this).attr('data-block-index')] = true;
		    } else {
			$(this).hide();
		    }
		}
	    });
	    if(text=='') {
		headers.show();
	    } else {
		headers.each(function(){
		    if(seen[$(this).attr('data-block-index')])
			$(this).show();
		    else
			$(this).hide();
		});

	    }
	});
    },
    handleMouseLeave:function(e) {
	this.setInContext(false);
    },
    extractEntryIds:function(chunk) {
	let regex =  /([a-z0-9]+-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]+)(.*)/;
	let ids = [];
	let match = chunk.match(regex);
	while(match) {
	    if(match.length==3) {
		ids.push(match[1]);
		match = match[2].match(regex);
	    } else {
		break;
	    }
	}
	return ids;
    },

    getEntryNames:function(ids, callback, immediate) {
	let func = ()=>{
	    let url = HU.url(RamaddaUtil.getUrl('/entry/names'),'entryids', Utils.join(ids,','));
	    this.getNamesPending = true;
	    $.getJSON(url, (data) =>{
		this.getNamesPending = false;
		callback(data);
	    });
	};
	if(immediate) {
	    func();
	    return;
	}
	this.getNamesTimeout =
	    setTimeout(()=> {
		func();
	    },1000);
    },
    
    showEntryPopup:function(entryId) {
	let entryDiv = HU.getUniqueId('');
	let message= HU.div([ATTR_ID,entryDiv,
			     ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_INLINE_BLOCK)]);

	this.showMessage(message);
	this.showingEntryPopup=true;
	this.handleEntriesPopup([entryId],entryDiv,HU.div([],'Shift-click to view:'));
    },

    setInContext:function(c,type,chunk,tagInfo) {
	this.inContext = c;
	let scroller = this.getScroller();
	if(this.tagMarker)
	    this.editor.session.removeMarker(this.tagMarker);
	this.tagMarker = null;
	if(this.getNamesTimeout)
	    clearTimeout(this.getNamesTimeout);
	this.getNamesTimeout = null;
	if(tagInfo && tagInfo.entryId) {
	    this.showEntryPopup(tagInfo.entryId);
	    return;
	}
	if(tagInfo && !tagInfo.chunk) return;
	if(c) {
	    scroller.css(CSS_CURSOR,CURSOR_CONTEXT_MENU);
	    let message= HU.b("Right-click: property menu; Shift/Double-click: editor");
	    this.showMessage(message);
	} else {
	    scroller.css(CSS_CURSOR,CURSOR_TEXT);
	    this.clearMessage();
	    if(this.lastTimeout)
		clearTimeout(this.lastTimeout);
	}
	this.lastTimeout = null;
    },
    handleMouseMove:function(e) {
	if(this.lastTimeout)
	    clearTimeout(this.lastTimeout);
	let func = () =>{
	    let position = this.getEditor().renderer.screenToTextCoordinates(e.x, e.y);
	    if(!position) return;
	    let tagInfo = this.getTagInfo(position);
	    if(tagInfo) {
		if(tagInfo.entryId && this.showingEntryPopup)
		    return;
		tagInfo.entryId = null;
		this.setInContext(true, tagInfo.type,tagInfo.chunk,tagInfo);
  	    } else {
		this.setInContext(false);
	    }
	};
	if(this.inContext) {
	    func();
	} else {
	    this.lastTimeout=setTimeout(func,1000);
	}
    },

    getWikiAttributes:function(tagInfo, callback) {
	if(this.wikiAttributes[tagInfo.tag]) {
	    return this.wikiAttributes[tagInfo.tag];
	}
	let merge = (list) =>{
	    if(!list) list = [];
	    list = list.filter(item=>{return item.p!='tt';}).map(item=>{
		if(!item.p) return item;
		//strip off the comments that can come from the server
		if(String(item.p).startsWith('#')) {
		    item.p = String(item.p).substring(1);
		}
		return item;
	    });
	    if(this.wikiAttributes[tagInfo.tag+'_extra']) {
		list=Utils.mergeLists(list,this.wikiAttributes[tagInfo.tag+'_extra']);
	    }		
	    return list;
	}
	if(!this.wikiAttributesFromServer) {
	    let url = RamaddaUtils.getUrl('/wikitags');
	    $.getJSON(url, (data) =>{
		this.wikiAttributesFromServer= data;
		callback(merge(this.wikiAttributesFromServer[tagInfo.tag]));
	    }).fail(data=>{
		alert("Error loading wiki tags");
		console.dir(data);
	    });
	    return false;
	}
	return merge(this.wikiAttributesFromServer[tagInfo.tag]);
    },

    getDisplayAttributes:function(tagInfo) {
	let title = null;
	let attrs = [];
	let display = null;
	let help = '';
	if(tagInfo.type=='plus' ||
	   (tagInfo.tag && tagInfo.tag!='display' && tagInfo.tag!='group')) {
	    return {attrs:null,title:null,display:null};
	}

	try {
	    display = new DisplayManager().createDisplay(tagInfo.type,{dummy:true});
	    if(display) {
		attrs = display.getWikiEditorTags();
		if(display.getTypeDef && display.getTypeDef()) {
		    help = display.getTypeDef().help;
		}

		if(display.getTypeLabel) {
		    title = display.getTypeLabel();
		    if(title==null) {
			title = Utils.makeLabel(tagInfo.type||"");
		    }


		    title =  title +" Properties";
		    let url = display.getTypeHelpUrl();
		    if(url) title = HU.href(url, title + SPACE +
					    HU.getIconImage(icon_help),
					    [ATTR_TARGET,'_ramaddahelp',ATTR_TITLE,'View help']);
		}
	    }
	} catch(e) {
	    console.log("Error getting attrs for:" + tagInfo.type +" error:" + e  + " stack:" +e.stack);
	}
	return {attrs:attrs,title:title,display:display,help:help};
    },

    
    wikiInitDisplaysButton:function() {
	if(!window.globalDisplayTypes) return;
	let id = this.getId();
	let button = jqid("displays_button"+ id);
        let types = window.globalDisplayTypes;
        let links = {};
        let cats = [];
        let displayTypes = [];
	DISPLAY_CATEGORIES.forEach(category=>{
	    links[category] = [];
	    cats.push(category);
	});
	types.forEach(type=>{
	    if (Utils.isDefined(type.forUser) && !type.forUser) {
		return;
	    }
	    let category = type.category ||  CATEGORY_MISC;
	    if (links[category] == null) {
                links[category] = [];
                cats.push(category);
	    }
	    let tooltip = type.tooltip??(type.label?HU.b(type.label):'');
	    tooltip = tooltip.replace(/"/g,"&quot;");
	    let click = "WikiUtil.insertDisplayText('" + id + "','" + type.type+"')";
	    let link = HU.div(['data-category',category,
			       ATTR_DATA_CORPUS,type.label+' ' + tooltip +' ' +'Data Displays',
			       ATTR_CLASS,'wiki-editor-popup-link'],
			      HU.href("#",type.label,[ATTR_CLASS,"display-link",
						      ATTR_TITLE,tooltip,"onclick", click]));
	    links[category].push(link);
        });
	let menuTags = '';
	let menu = HU.open(TAG_TABLE)+HU.open(TAG_TR,[ATTR_VALIGN,ALIGN_TOP]);
        for (let i = 0; i < cats.length; i++) {
	    let cat = cats[i];
	    let menuItems = Utils.join(links[cat],"<div>\n");
	    menuTags+=  HU.div([ATTR_STYLE,HU.css(CSS_VERTICAL_ALIGN,ALIGN_TOP,
						  CSS_MARGIN_RIGHT,HU.px(4),
						  CSS_DISPLAY,DISPLAY_INLINE_BLOCK)],
			       Utils.join(links[cat],""));	    
	    menu += HU.td(['data-category',cat,ATTR_CLASS,'wiki-editor-display-category'],
			  HU.div([ATTR_STYLE,HU.css(CSS_MARGIN_RIGHT,HU.px(5))], HU.b(cat)) +
			  HU.open(TAG_DIV,[ATTR_STYLE,HU.css(CSS_MARGIN_RIGHT,HU.px(5),
							     CSS_MAX_HEIGHT,HU.px(250),
							     CSS_OVERFLOW_Y,OVERFLOW_AUTO)]) + menuItems);
        }
	menu = HU.div([ATTR_ID,"wiki-display-popup",
		       ATTR_STYLE,HU.css(CSS_FONT_SIZE,HU.pt(10),CSS_WIDTH,HU.px(800))], menu);
	this.displaysText = menuTags;


	let expand = HU.span([ATTR_TITLE,"Expand",
			      ATTR_CLASS,CLASS_CLICKABLE,
			      ATTR_ID,this.domId(ID_EXPAND_WIKI_MENU)], 
			     HU.getIconImage("fas fa-maximize"));
	let header = HU.input('','',[ATTR_CLASS,'ramadda-pagesearch-input',
				     ATTR_PLACEHOLDER,'Search',
				     ATTR_ID,this.domId('displaysearch'),
				     ATTR_WIDTH,10])+
	    HU.space(2) + expand;


	let contents = HU.div([ATTR_STYLE,HU.css(CSS_MARGIN,HU.px(10))],
			      header+ HU.div([ATTR_ID,this.domId(ID_EXPANDED_WIKI_MENU)]) +
			      HU.div([ATTR_ID,this.domId(ID_UNEXPANDED_WIKI_MENU)],menu));

	button.click(() =>{
	    let init = ()=>{
		let links = jqid("wiki-display-popup").find(HU.dotClass('display-link'));
		links.tooltip({
		    classes: {"ui-tooltip": "wiki-editor-tooltip"},
		    content: function () {
			return $(this).prop(ATTR_TITLE);
		    },
		    show: { effect: 'slide', delay: 500, duration: 400 },
		    position: { my: POS_LEFT_TOP, at: POS_RIGHT_TOP }		
		});
		let tt  =    jqid("wiki-display-popup").tooltip({
		    classes: {"ui-tooltip": "wiki-editor-tooltip"},
		    content: function () {
			return $(this).prop(ATTR_TITLE);
		    },
		    show: { effect: 'slide', delay: 500, duration: 400 },
		    position: { my: POS_LEFT_TOP, at: POS_RIGHT_TOP }		
		});
	    };

	    if(this.wikiDisplayPopup) this.wikiDisplayPopup.remove()
	    let popup = this.wikiDisplayPopup =
		HU.makeDialog({
		    content:contents,
		    my:POS_LEFT_TOP,
		    at:"left-200px bottom",
		    title:"",
		    anchor:button,
		    draggable:true,
		    header:true,
		    initCall:init});
	    if(wikiPopup) wikiPopup.hide();
	    popup.tooltip();
	    let expanded = false;
	    let exDiv=null;

	    this.jq(ID_EXPAND_WIKI_MENU).click(()=>{
		if(!exDiv) {
		    exDiv='';
		    popup.find(HU.dotClass('wiki-editor-display-category')).each(function() {
			let cat = $(this).attr('data-category');
			let inner = HU.open(TAG_TABLE,[ATTR_WIDTH,HU.perc(100),
						       ATTR_STYLE,
						       HU.css(CSS_WIDTH,HU.perc(100),
							      'table-layout','fixed',
							      CSS_BORDER_COLLAPSE,'separate',
							      CSS_BORDER_SPACING, HU.px(4))]);
			inner+=HU.open(TAG_TR,[ATTR_VALIGN,ALIGN_TOP]);
			let cnt = 0;
			let links = $(this).find(HU.dotClass('display-link'));
			links.each(function() {
			    let click = $(this).attr('onclick');
			    cnt++;
			    if(cnt>4) {
				cnt=1;
				inner+=HU.close(TAG_TR)+HU.open(TAG_TR,[ATTR_VALIGN,ALIGN_TOP]);
			    }
			    let c = $(this).attr(ATTR_TITLE);
			    let div=HU.div([ATTR_CLASS,CLASS_CLICKABLE,
					    ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_INLINE_BLOCK)],
					   c);
			    let td=HU.tag(TAG_TD,
					  ['data-category',cat,
					   ATTR_ONCLICK,click,
					   ATTR_CLASS,HU.classes(CLASS_HOVERABLE,'wiki-editor-popup-link'),
					   ATTR_WIDTH,HU.perc(25),
					   ATTR_STYLE,HU.css(CSS_BORDER,CSS_BASIC_BORDER,
							     CSS_MARGIN,HU.px(6),
							     CSS_PADDING,HU.px(4))],div);
			    inner+=td;
			    inner+='\n';
			});
			inner+=HU.close(TAG_TR,TAG_TABLE);
			exDiv+=HU.center(HU.div([ATTR_CLASS,'wiki-editor-display-category',
						 'data-category',cat,
						 ATTR_STYLE,HU.css(CSS_TEXT_ALIGN,ALIGN_CENTER,
								   CSS_MARGIN_TOP,HU.px(10),
								   CSS_FONT_WEIGHT,FONT_BOLD)], cat)) +inner;
		    });
		    //		    exDiv=HU.div([ATTR_STYLE,HU.css(CSS_MARGIN,HU.px(50),CSS_WIDTH,HU.px(500))],exDiv);
		    exDiv=HU.div([ATTR_STYLE,HU.css(CSS_MAX_HEIGHT,HU.px(500),
						    CSS_OVERFLOW_Y,OVERFLOW_AUTO,CSS_MIN_WIDTH,HU.px(700),
						    CSS_MAX_WIDTH,HU.px(700),CSS_OVERFLOW_X,OVERFLOW_AUTO)],
				 exDiv);
		    let ex = $(exDiv).appendTo(_this.jq(ID_EXPANDED_WIKI_MENU));
		    ex.find(TAG_IMG).attr(ATTR_WIDTH,HU.px(200)).css(CSS_MAX_WIDTH,HU.perc(100));
		}
		expanded = !expanded;
		if(expanded) {
		    _this.jq(ID_EXPAND_WIKI_MENU).html(HU.getIconImage("fas fa-minimize"));
		    _this.jq(ID_EXPANDED_WIKI_MENU).show();
		    _this.jq(ID_UNEXPANDED_WIKI_MENU).hide();
		} else {
		    _this.jq(ID_EXPAND_WIKI_MENU).html(HU.getIconImage("fas fa-maximize"));
		    _this.jq(ID_EXPANDED_WIKI_MENU).hide();
		    _this.jq(ID_UNEXPANDED_WIKI_MENU).show();
		}
	    });

	    
	    let _this = this;
	    this.jq('displaysearch').focus();
	    this.jq('displaysearch').keyup(function(event) {
		let text = $(this).val().trim().toLowerCase();
		let seen = {};
		let displayLinks = popup.find(HU.dotClass('wiki-editor-popup-link'));
		let headers = popup.find(HU.dotClass('wiki-editor-display-category'));
		displayLinks.each(function() {
		    if(text=='') {
			$(this).show();
		    } else {
			let corpus = $(this).attr(ATTR_DATA_CORPUS);
			if(!corpus) corpus = $(this).attr(ATTR_TITLE);
			if(!corpus) {
			    corpus=$(this).html();
			}
			if(!corpus) {
			    console.log('no corpus',$(this).html());
			    return;
			}
			corpus =  corpus.toLowerCase();
			if(corpus.indexOf(text)>=0) {
			    $(this).show();
			    seen[$(this).attr('data-category')] = true;
			} else {
			    $(this).hide();
			}
		    }
		});
		if(text=='') {
		    headers.show();
		} else {
		    headers.each(function(){
			if(seen[$(this).attr('data-category')])
			    $(this).show();
			else
			    $(this).hide();
		    });
		}
	    });

	    wikiPopup =  popup;
	});
	
    },

    setEditMode:function(mode) {
	let btn = jqid(this.id+'_toolbar_edit');
	this.editMode = mode;
	let scroller = this.getScroller();
	if(!this.editMode) {
	    btn.find(TAG_I).css(CSS_COLOR,'#aaa');
	    btn.css(CSS_BACKGROUND,COLOR_TRANSPARENT);
	    scroller.css(CSS_CURSOR,CURSOR_TEXT);
	    return
	}
	btn.find(TAG_I).css(CSS_COLOR,'blue');
	btn.css(CSS_BACKGROUND,'#aaa');
	scroller.css(CSS_CURSOR,CURSOR_POINTER);
    },
    initTagSearch:function() {
	let popup = '';
	if(!this.toolbar) return;
	if(!this.formId) return;
	HU.findClass(this.toolbar,'wiki-menubar-tags').each(function(){
	    if(popup!='')popup+=HU.thinLine();
	    let title = $(this).attr(ATTR_DATA_TITLE);
	    popup+=HU.center(HU.b(title));
	    let html = $(this).html();
	    html = html.replace(/class="\s*wiki-editor-popup-link\s*"/g,
				HU.attrs(ATTR_DATA_CORPUS2,title,
					 ATTR_CLASS,'wiki-editor-popup-link'));
	    popup+=html;
	});
	if(this.displaysText) {
	    popup+=HU.thinLine() +
		HU.center(HU.b("Data Displays")) +this.displaysText;
	}
	let searchField= HU.input('','',[ATTR_PLACEHOLDER,'Find tag',
					 ATTR_CLASS,'ramadda-pagesearch-input',
					 ATTR_ID, this.domId('tagsearch'),
					 ATTR_STYLE,HU.css(CSS_MARGIN_TOP,HU.px(4)),
					 ATTR_WIDTH,10]);

	popup = HU.div([ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(600),
					  CSS_HEIGHT,HU.px(300),
					  CSS_MAX_HEIGHT,HU.px(300),
					  CSS_OVERFLOW_Y,OVERFLOW_AUTO)],popup);

	popup = searchField  + popup;

	popup = HU.div([ATTR_CLASS,CLASS_DIALOG],popup);
	let _this = this;
	this.toolbarEditButton = jqid(this.id+'_toolbar_edit');
	this.toolbarEditButton.click(()=>{
	    this.setEditMode(!this.editMode);
	});

	jqid(this.id+'_toolbar_search').click(function(){
	    if(this.tagSelectDialog) this.tagSelectDialog.remove();
	    this.tagSelectDialog =HU.makeDialog({
		content:popup,
		anchor:$(this),
		at:'left+300 bottom+40',
		title:'All Tags',
		header:true,
		draggable:true});
	    _this.jq('tagsearch').focus();
	    this.tagSelectDialog.find(TAG_A).tooltip({
		classes: {'ui-tooltip': 'wiki-editor-tooltip'},
		content: function () {
		    return $(this).prop(ATTR_TITLE);
		},
		show: { effect: 'slide', delay: 500, duration: 400 },
		position: { my: POS_LEFT_TOP, at: POS_RIGHT_TOP }
	    });


	    HU.findClass(this.tagSelectDialog,'wiki-editor-popup-category').css(CSS_DISPLAY,DISPLAY_NONE);
	    let tags = this.tagSelectDialog.find(HU.dotClass('wiki-editor-popup-link'));
	    //	    let tags = this.tagSelectDialog.find(TAG_A);	    
	    _this.jq('tagsearch').keyup(function(event) {
		let text = $(this).val().trim().toLowerCase();
		HU.doPageSearch(text,tags);
	    });
	});
    },
    initAttributes:function() {
	this.groupAttributes = [
	    {label:'Collection Properties'},
	    {p:'orderby',
	     ex:'name_up|name_down|date_up|date_down|changedate_up|createdate_up|entryorder_up|size_up|number_up|folder_up|type_up|field:<column>',
	     tt:'sort type: name, date, change date, create date, etc',
	     help:'/userguide/wiki/sortorder.html#heading-sorting_with_wiki_text'},
	    {p:'ascending',ex:'true',tt:'direction of sort.'},
	    {label:'Specify entries',p:'entries',ex:'\"entryid1,entryid2,entryid3..\"',tt:'comma separated list of entry ids to use' },
	    {label:'Specify entries by search',p:'entries',ex:'search:type:<some type>;orderby:date;ascending:false',tt:'comma separated list of entry ids to use' },	    
	    {p:'entries.filter',ex:'file|folder|image|type:some type|geo|name:name pattern|suffix:file suffixes',tt:'allows you to select what entries to use'},
	    {p:'exclude',ex:'entryid1,entryid2,entryid3..',tt:'comma separated list of entry ids to not use'},
	    {p:'first',ex:'entryid1,entryid2,entryid3..',tt:'comma separated list of entry ids to use first'},
	    {p:'last',ex:'entryid1,entryid2,entryid3..',tt:'comma separated list of entry ids to use last'},
	    {p:'max',ex:'number of entries to use',tt:'max number of entries to use'},
	    {p:'ignoreRequestOrderBy',ex:'true',tt:'If showing multiple lists in one page this keeps one list sort from affecting this list sort'},	    
	];

	this.wikiAttributesFromServer = null;
	let treeAttrs = Utils.mergeLists([
	    {label:'Table Tree'},
	    {p:'simple',ex:true},
	    {p:'columns',ex:'name,date,createdate,creator,download,size,type,attachments'},
	    {p:'showHeader',ex:false},
	    {p:'showDate',ex:false},
	    {p:'showTime',ex:true},	    
	    {p:'showCreateDate',ex:false},
	    {p:'showSize',ex:false},
	    {p:'showType',ex:false},
	    {p:'showDownload',ex:false},	    
	    {p:'showCreator',ex:true},
	    {p:'showEntryOrder',ex:true},	    
	    {p:'showAttachments',ex:'true'},				
	    {p:'showIcon',ex:false},
	    {p:'showThumbnails',ex:false},
	    {p:'showArrow',ex:false},
	    {p:'showForm',ex:false},
	    {p:'textStyle',tt:'Style for the text in the table'},
	    {p:'textClass'},	    
	    {p:'formOpen',ex:true,tt:'Show the Apply action form by default'},	    
	    {p:'showCrumbs',ex:true},
	    {p:'nameWidth',ex:'120'},
	    {p:'dateWidth',ex:'120'},		
	    {p:'sizeWidth',ex:'120'},
	    {p:'typeWidth',ex:'120'},
	    {p:'attachmentsWidth',ex:'120'},
	    {p:'metadataDisplay1',
	     ex:'<metadata type>:template=<b>{attr1}_colon_</b> {attr2}:separator=;',
	     tt:'Add metadata under the name. e.g.: type1:template={attr1},type2:template={attr1}_colon_ {attr2}'},

	    {p:'message',ex:''},
	    {p:'treePrefix',ex:''},
	    {p:'groupBy',ex:'field_name',tt:'group the tables from the entrys field'},
	    {p:'groupLabelTemplate',ex:'Field: ${label}'},
	    {p:'groupLayout',ex:'linear|tabs|accordion'},
	    {p:'addPageSearch',d:true,tt:'Add the page search form'},
	    {p:'chunkSize',ex:'10',tt:'break up the list of entries into chunkSize lists and display each list'},
	    {p:'numChunks',ex:'2',tt:'how many entry chunks'},
	    {p:'chunkColumns',ex:'2',tt:'how many columns use \"numChunks\" to match number of chunks'},
	    {p:'chunkStyle',ex:'margin:10px;',tt:'chunk style'}
	],this.groupAttributes);
	let mapProperties = [
	    {label:'Map Properties'},
	    {p:'icon',ex:'#/icons/dots/green.png' },
 	    {p:'width',ex:'100%'},
	    {p:'height',ex:'400'},
	    {p:'defaultMapLayer',tt:'Default map layer. Look in the map layer list for ids',
	     ex:'osm|google.roads|esri.street|google.hybrid|google.roads|google.terrain|google.satellite|opentopo|esri.topo|usfs|usgs.topo|naip|usgs.imagery|esri.shaded|esri.lightgray|esri.darkgray|esri.terrain|shadedrelief|esri.aeronautical|historic|osm.toner|osm.toner.lite'},	     
	    {p:'overlays',tt:'Comma separated list of map overlays. Look in the map layer list for ids'},	    
	    {p:'detailed',ex:'true',tt:'Add map layers, etc'},
	    {p:'wrapDateLine',ex:false,tt:'Default is to wrap the date line'},
	    {p:'displayDiv',tt:'ID of div to show popup in'},
	    {p:'displayColumns',ex:2,tt:'For multiple feature popups'},	    
	    {p:'displayDivSticky',ex:true,tt:'Keep the popup display in the div'},	    
	    {p:'listEntries',ex:'true'},
	    {p:'listInMap',ex:'true'},
	    {p:'showEntriesSearch',ex:'true'},	    
	    {p:'showCheckbox',ex:'true'},
	    {p:'listHeader'},
	    {p:'listWidth',ex:'300px'},
	    {p:'listIconSize',ex:'24px'},				
	    {p:'skipEntries',ex:true,tt:'Don\'t show the entries'},
	    {p:'addLabel',ex:true},
	    {p:'declutter',ex:true},
	    {p:'fontSize',ex:'10pt'},
	    {p:'textBackground',ex:'white'},
	    {p:'textPadding',ex:4},	    	    	    
	    {p:'labelMaxLength',ex:20},
	    {p:'marker1',ex:'latitude:40,longitude:-105,color:red,radius:4,text:Some text',
	     tt:'Can do marker1 ... markerN'},
	    {p:'credits',tt:'Text to show at the bottom of the map'},
	    {p:'hideIfNoLocations',tt:'Do not show map if no georeferenced data'},
	    {p:'details',ex:'false'},
	    {p:'showLines',ex:'true'},
	    {p:'showCircles',ex:'true'},
	    {p:'azimuthLength',tt:'km',d:'1.0'},
	    {p:'azimuthColor',ex:'red'},
	    {p:'azimuthWidth',ex:'2'},				
	    {p:'showBounds',ex:'false'},
	    {p:'showMarkers',ex:'false'},
	    {p:'showCameraDirection',ex:'false'},		
	    {p:'showLocationSearch',ex:'true'},
	    {p:'showSearch',ex:'false'},
	    {p:'showLayerToggle',ex:'true'},
	    {p:'showLatLonLines',ex:'true'},
	    {p:'showScaleLine',ex:'true'},
	    {p:'showLayerSwitcher',ex:'true'},
	    {p:'showLatLonPosition',ex:'true'},
	    {p:'showZoomPanControl',ex:'true'},
	    {p:'showZoomOnlyControl',ex:'true'},
	    {p:'showBookmarks',ex:'true'},
	    {p:'showBounds',ex:'true'},
	    {p:'showOpacitySlider',ex:'true'},
	    {p:'useThumbnail',ex:'true',tt:'Use the entry thumbnail'},		
	    {p:'addImageLayer',ex:'true',tt:'add the image as a georeferenced image layer'},

	    {p:'iconSize',ex:'32'},
	    {p:'iconWidth',ex:'32'},
	    {p:'iconHeight',ex:'32'},				
	    {p:'layerStrokeColor',ex:'red'},
	    {p:'layerStrokeWidth',ex:'2'},				
	    {p:'layerFillColor',ex:'red'},
	    {p:'layerFillOpacity',ex:'0.5'},				

	    {p:'rules',ex:'attr1:== or != or &lt; or &gt; or  ~ (like):value:fillColor:red:strokeColor:black;attr2:',
	     tt:'Specify style rules based on feature properties'},
	    {p:'pointRadius',ex:''},
	    {p:'strokeColor',ex:''},
	    {p:'strokeWidth',ex:''},
	    {p:'fillOpacity',ex:''},
	    {p:'fillColor',ex:''},
	    {p:'layerStrokeColor',ex:''},
	    {p:'layerStrokeWith',ex:''},
	    {p:'layerFillColor',ex:''},
	    {p:'layerFillOpacity',ex:''},
	    {p:'highlightStrokeColor',ex:''},
	    {p:'highlightFillColor',ex:''},
	    {p:'highlightStrokeWidth',ex:''},
	    {p:'highlightFillOpacity',ex:''},
	    {p:'zoomToLayer',tt:'Zoom to the layer extent on load',ex:'false'},
	    {p:'popupWidth',ex:'200'},
	    {p:'popupHeight',ex:'200'},				
	    {p:'doPopup',ex:'false'},
	    {p:'doFeatureSelect',ex:'false'},	    

	    {p:'doPopupSlider',ex:'true',tt:'Show the popup text on the side using a fixed position'},
	    {p:'popupSliderRight',ex:'true'},
	    {p:'enableDragPan',ex:'false'},
	    {p:'addMarkerOnClick',ex:'true'},
	    {p:'markerIcon',ex:'/repository/icons/map/marker-blue.png'},		
	    {p:'linked',ex:'true'},
	    {p:'linkMouse',ex:'true'},
	    {p:'linkGroup',ex:'some name'},		


	    {p:'layer',ex:'osm|esri.topo|google.roads|google.hybrid|esri.street|opentopo|usfs|caltopo.mapbuilder|usgs.topo|google.terrain|google.satellite|naip||naip.esri|naip.caltopo|usgs.imagery|esri.shaded|esri.lightgray|esri.darkgray|esri.terrain|shadedrelief|publiclands|historic|esri.aeronautical|osm.toner|osm.toner.lite|cartolight|watercolor|lightblue|blue|white|black|gray'},
	    {p:'iconsonly',ex:'false'}];


	this.oneLiners = {
	    iframe:{
		title:'Iframe',
		attributes:[
		    'URL',
		    'height="600px"',
		    'class="ramadda-iframe-progress"',
		    'style=""'  
		]
	    },
	    section: {
		title:'Section',
		attributes:[
		    {p:'title="{{name}}"',label:'Title'},
		    {p:'subTitle="{{name}}"',label:'Sub-title'},		    
		    {p:'titleStyle=""',label:'Title Style'},
		    {p:'style=""',label:'Section Style'},
		    {p:'tight=true',label:'Tight Section'},		    
		    {p:'label="{{name}}"',label:'Label'},
		    {p:'heading="{{name}}"',label:'Heading'},		    		    
		    {p:'----',label:'Section line'},
		    {p:'#',label:'Even/Odd'},
		    {p:'background=grid',label:'Grid Background'},
		    {p:'background=map',label:'Map Background'},
		    {p:'background=globe',label:'Globe Background'}		    		    ,
		]
	    },
	    hbox:[
		'space=10','style=""'
	    ],
	    menu:[
		'width=30px',
		'menuDown=true',
		'noBorder=true',
		'noIcon=true'
	    ],
	    popup: {
		attributes:[
		    'link="Link"',
		    'icon="fa-solid fa-arrow-right-from-bracket"',
		    'title="Title"',
		    'header=true',
		    'draggable=true',
		    'decorate=true',
		    'sticky=true',
		    'my=""',
		    'at=""',
		    'animate=false'
		]
	    },
	    tabs: {
		title:'Tabs',
		attributes:[
		    {p:'center=true',label:'Center Tabs'},
		    {p:'min=true',label:'Minimal Tabs'},
		    {p:'minArrow=true',label:'Minimal with Arrow'},
		    {p:'transparent=true',label:'Transparent'},		    		    
		    {p:'tight=true',label:'Tight'},
		    {p:'minHeight="200px"',label:'Min Height'},		    
		    {p:'noBorder=true',label:'No Border'},		    
		    {p:'cullEmpty=true',label:'Cull Empty'},
		]
	    },
	    accordion:{
		attributes:[
		    {p:'decorate=false'},
		    {p:'collapsible=true'},
		    {p:'activeSegment=0'},
		    'animate=2000'
		]
	    },
	    table: {
		attributes:[
		    {p:'height=400'},
		    {p:'hover=true'},
		    {p:'cellborder=true'},
		    {p:'rowborder=true'},
		    {p:'stripe=true'},
		    {p:'ordering=true'},
		    {p:'paging=true'},
		    {p:'searching=true'}
		]

	    },
	    inset:{
		attributes:[
		    {p:'space=10px'},
		    {p:'top=10px'},
		    {p:'bottom=10px'},
		    {p:'left=10px'},
		    {p:'right=10px'}
		]
	    },
	    navtop:{
		title:'Top Navigation',
		attributes:[
		    {p:'minHeadings=2',label:'Min headings to show'},		    
		    {p:'fixed=true',label:'Fixed scroll'},
		    {p:'fixedHeight=400px',label:'Fixed scroll height'},		    
		    {p:'delimiter=X',label:'Delimiter'},
		]},
	    "if":{
		title:'If Block',
		attributes:[
		    {p:'entry=entry_id',label:'Is entry'},
		    {p:'isgeoreferenced=true',label:'Is georeferenced'},
		    {p:'hasdescription=true',label:'Has description'},
		    {p:'haschildren=true',label:'Has children'},
		    {p:'hasthumbnail=true',label:'Has thumbnail image'},
		    {p:'size="<10MB"',label:'File size'},
		    {p:'isfile=true',label:'Is a file'},
		    {p:'candoedit=true',label:'User can edit'},
		    {p:'candonew=true',label:'User can create new entry'},
		    {p:'candofile=true',label:'User can access file'},
		    {p:'admin=true',label:'User is Admin'},
		    {p:'anonymous=true',label:'User is Anonymous'},
		    {p:'users=id1,id2',label:'Is certain user'},
		    {p:'notusers=id1,id2',label:'Is not certain user'},
		    {p:'column=value',label:'Entry has column value'},
		    {p:'hasChildrenOfType=some_type',label:'Has children of type'},
		    {p:'orlogic=true',label:'Use or logic'},
		]
	    },
	    enlarge:[
		'height="200"',
		'enlargeLabel="Show more"',
		'shrinkLabel="Show less"'
	    ],
	    balloon:[
		'avatar=true',
		'width=400px',
		'style="background:#fffeec;"'
	    ],
	    draft:['height="600px"'],
	    splash:['style=""'],	    
	    pre:['addCopy=true','addDownload=true'],
	    row: ['tight=true'],
	    col:{title:'Column',
		 attributes:['style=""']
		},
	    pagesearch: {title:'Page Search',
			 attributes:[{p:'label='},
				     {p:'focus=true'},
				     {p:'selector=""'},
				     {p:'hideAll=true'}]
			}
	}

	this.wikiAttributes = {
	    tree: treeAttrs,	
	    tabletree: treeAttrs,
	    gallery_extra:this.groupAttributes,
	    entries_template:Utils.mergeLists([
		{label:'Entries Template'},
		{p:'template',ex:'${name link=true}'},
		{p:'before'},
		{p:'after'}

	    ],		
					      this.groupAttributes),
	    links: Utils.mergeLists([
		{label:'Links Properties'},
		{p:'info',ex:'List children entries'},
		{p:'showIcon',ex:'false'},
		{p:'showDescription',ex:'true'},
		{p:'showSnippet',ex:'true'},
		{p:'linkresource',ex:'true',tt:'Link to the resource'},
		{p:'linksBefore',ex:'url1;label1,url2;label2'},
		{p:'linksAfter',ex:'url1;label1,url2;label2'},		
		{p:'separator',ex:'',tt:'Separator between links'},
		{p:'horizontal',ex:'true',tt:'Display horizontallly'},
		{p:'output',ex:'',tt:'Link to output'},
		{p:'target',ex:'_target',tt:'link target'},
		{p:'tagopen',ex:'html before link'},
		{p:'tagclose',ex:'html after link'},	
		{p:'linksBefore',ex:'"url;label,url;label"'},
		{p:'linksAfter',ex:'"url;label,url;label"'},		
		{p:'innerClass',ex:''},
		{p:'class',ex:'',tt:'link css class'},
		{p:'style',ex:'',tt:'link style'},
		{p:'chunkSize',ex:'10',tt:'break up the list of entries into chunkSize lists and display each list'},
		{p:'numChunks',ex:'2',tt:'how many entry chunks'},
		{p:'chunkColumns',ex:'2',tt:'how many columns use \"numChunks\" to match number of chunks'},
		{p:'chunkStyle',ex:'margin:10px;',tt:'chunk style'}		
	    ],
				    this.groupAttributes),		   
	    section: [
		{label:'Section Properties'},
		{p:'title',ex:'"{{name}}"'},
		{p:'subTitle',ex:'""'},
		{p:'style',ex:'""'},
		{p:'titleStyle',ex:'""'},
		{p:'----',tt:'Add a line'},
		{p:'#',tt:'Colored sections'}				
	    ],
	    row: [
		{label:'Row Properties'},
		{p:'tight',ex:'true',tt:'Layout rows with no space'}
	    ],
	    list: Utils.mergeLists([
		{label:'List Properties'},
		{p:'info',ex:':List children entries'},
		{p:'showIcon',ex:'false'},
		{p:'showDescription',ex:'true'},
		{p:'showSnippet',ex:'true'},		
		{p:'linkresource',ex:'true',tt:'Link to the resource'},
		{p:'separator',ex:'',tt:'Separator between links'},
		{p:'output',ex:'',tt:'Link to output'},
		{p:'tagopen',ex:'',tt:'html before link'},
		{p:'tagclose',ex:'',tt:'html after link'},	
		{p:'innerClass',ex:''},
		{p:'class',ex:'',tt:'link css class'},
		{p:'style',ex:'',tt:'link style'},
		{p:'chunkSize',ex:'10',tt:'break up the list of entries into chunkSize lists and display each list'},
		{p:'numChunks',ex:'2',tt:'how many entry chunks'},
		{p:'chunkColumns',ex:'2',tt:'how many columns use \"numChunks\" to match number of chunks'},
		{p:'chunkStyle',ex:'margin:10px;',tt:'chunk style'}],
				   this.groupAttributes),

	    information: [
		{label:'Information Properties'},
		{p:'info',ex:'Show entry information'},
		{p:'showResource',ex:'true'},
		{p:'showBase',ex:'true'},
		{p:'showDetails',ex:'true'},
		{p:'showAttachments',ex:'false'},
		{p:'showMetadata',ex:'false'},
		{p:'menus',ex:'file,edit,view,feeds,other,service'},
		{p:'menusTitle',ex:'Services'}],
	    description: [
		{label:'Description Properties'},
		{p:'wikify',ex:'true'},
		{p:'prefix',ex:''},
		{p:'suffix',ex:''},
		{p:'convert',ex:'_newline=true'},		
	    ],
	    resource: [
		{label:'Resource Properties'},
		{p:'info',ex:'',tt:'Link to the resource'},
		{p:'title',ex:''},
		{p:'includeIcon',ex:'true'},	
		{p:'url',ex:'true',tt:'Just include the URL'},
		{p:'message',ex:'',tt:'Message to show when no resource'},
	    ],
	    link: [
		{label:'Link Properties'},
		{p:'info',ex:'Link to the entry'},
		{p:'linkresource',ex:'true',tt:'Link to the resource'},
		{p:'button',ex:'true',tt:'Make a button'},
		{p:'title',ex:'',tt:'Title to use'},
		{p:'action',tt:'Entry action',ex:'edit|access'},
		{p:'output',ex:'output type',tt:'Link to the given output'},
	    ],
	    daterange: [
		{label:'Date Range Properties'},
		{p:'format',ex:'yyyy-MM-dd HH:mm:ss Z'},
		{p:'separator',ex:''},
	    ],
	    html: [
		{label:'HTML Properties'},
		{p:'info',ex:'true', tt:'Include the HTML of the entry'},
		{p:'children',ex:'true',tt:'Include HTML of children entries'},
		{p:'showTitle',ex:'false'},		
	    ],


	    map: Utils.mergeLists(mapProperties,this.groupAttributes),
	    mapentry:Utils.mergeLists(mapProperties,this.groupAttributes),
	    name:[
		{label:'Name Properties'},
		{p:'link',ex:'true',tt:'Link to the entry'}],

	    property: [
		{label:'Property Properties'},
		{p:'name',ex:''},
		{p:'value',ex:''}],


	    group: Utils.mergeLists([
		{label:'Group Properties'},
		{p:'showMenu',ex:'true'},	      
		{p:'showTitle',ex:'true'},
		{p:'layoutType',ex:'table|flextable|tabs|columns|rows'},
		{p:'layoutColumns',ex:'1'},
		{p:'divid',ex:'',tt:'Specify a div id to write displays into'}]),
	    tabs:Utils.mergeLists([
		{label:'Tabs Properties'},
		{p:'tag',ex:'html'},
		{p:'tabsStyle',ex:'min|center|minarrow'},
		{p:'showLink',ex:'false'}, 
		{p:'includeIcon',ex:'true'},
		{p:'textposition',ex:'top|left|right|bottom'}, 
	    ], this.groupAttributes),

	    grid: Utils.mergeLists([
		{label:'Grid Properties'},
		{p:'tag',ex:'card'},
		{p:'width',ex:'300'},
		{p:'inner-height',ex:'100'},
		{p:'showIcon',ex:'true'},
		{p:'weights',ex:'4,4,4'},
		{p:'randomCount',ex:6,tt:'Only show a random selection of entries'},
		{p:'showSnippet',ex:'false'},
		{p:'showSnippetHover',ex:'true'},
		{p:'showLink',ex:'false'},
		{p:'showHeading',ex:'true'},
		{p:'showLine',ex:'true'},
		{p:'showSnippetHover',ex:'true'},		
		{p:'showPlaceholderImage',ex:'true',tt:'Show placeholder image'},
		{p:'addTags',ex:'true'},
		{p:'tagTypes',ex:'content.keyword'},
		{p:'addPageSearch',d:true,tt:'Add the page search form'},
		{p:'captionPrefix',ex:'Click to view example: ',tt:'To use for popup images'}],
				   this.groupAttributes),
	    frames: Utils.mergeLists([
		{label:'Frames Properties'},
		{p:'width',ex:'400'},
		{p:'height',ex:'400'},
		{p:'showIcon',ex:'false'},
		{p:'leftWidth',ex:'2'},
		{p:'tocStyle',ex:'font-size:9pt;'},
		{p:'template',ex:'page template or default'},
		{p:'rightWidth',ex:'10'},		
		{p:'noTemplate',ex:'true',tt:'Don\'t use the page template in the frame'}],
				     this.groupAttributes),
	    accordian: Utils.mergeLists([
		{label:'Accordian Properties'},
		{p:'tag',ex:'html'},
		{p:'collapse',ex:'false'},
		{p:'border',ex:'0'},
		{p:'showLink',ex:'true'},
		{p:'includeIcon',ex:'false'},
		{p:'textposition',ex:'left'},],
					this.groupAttributes),

	    table: Utils.mergeLists([
		{label:'Table Properties'},
		{p:'showEntryDetails',ex:'false'},
		{p:'columns',ex:'name,file,createdate,changedate,fromdate,todate,#entryField1,#entryField2'},
		{p:'tableOrdering',ex:'true'},
		{p:'showAllTypes',ex:'true'},
		{p:'showCategories',ex:'true'},
		{p:'showDate',ex:'true'},
		{p:'showCreateDate',ex:'true'},
		{p:'showChangeDate',ex:'true'},
		{p:'showColumns',ex:'false'},		
		{p:'show&lt;column name&gt',ex:'false',tt:'show or hide the given column'},
		{p:'nameLabel',tt:'Override the name label'}],
				    this.groupAttributes),
	    
	    recent: Utils.mergeLists([
		{label:'Recent Properties'},
		{p:'info',ex:'',tt:'List N days recent entries by day'},

		{p:'days',ex:'num days'},],
				     this.groupAttributes),


	    multi: [
		{label:'Multi Properties'},
		{info:'Create multiple wiki tags'},
		{p:'_tag',ex:'tag to create'},
		{p:'_template',ex:'',tt:'wiki text template. Escape { and } with backslash'},
		{p:'_entries',ex:'entries',tt:'entries to apply to'},
		{p:'_headers',ex:'comma separated headers'},
		{p:'_headerTemplate',ex:':heading {{name link=true}}'},
		{p:'_columns',ex:'number of columns'},
		{p:'_width',ex:'200',tt:'Set the width and flow the blocks'},
		{p:'_style',ex:'padding:10px;',tt:'Style for each block'},		
		{p:'first',ex:'.&lt;some attribute&gt;=\'attr for first tag\''},
		{p:'last',ex:'.&lt;some attribute&gt;=\'attr for last tag\''},
		{p:'notlast',ex:'.&lt;some attribute&gt;=\'attr for first N tags\''},
		{p:'notfirst',ex:'.&lt;some attribute&gt;=\'attr for last N tags\''},
	    ],        

	    menu: [
		{label:'Menu Properties'},
		{p:'menus',ex:'file,edit,view,feeds,other'},
		{p:'popup',ex:'true'},
		{p:'breadcrumbs',ex:'true'},

	    ],
	}
    }
}

function getWikiEditorMenuBlocks(attrs,forPopup,id) {
    let blocks = [];
    let block = null;
    let addBlock = (title)=> {
	let items = [];
	blocks.push(block={index:blocks.length,title:title,items:items});
    };
    let itemClass = HU.classes(CLASS_MENUITEM, (forPopup?HU.classes(CLASS_HOVERABLE,CLASS_HIGHLIGHTABLE):""));
    let currentLabel = '';
    let processAttr =(tag)=>{
	if(tag.inline|| tag.inlineLabel) {
	    addBlock(tag.inline || tag.inlineLabel);
	    return;
	}
	if(tag.label && !tag.p) {
	    currentLabel = tag.label;
	    addBlock(tag.label);
	    return;
	}
	if(tag.info) {
	    block.items.push(HU.div([ATTR_CLASS, itemClass],
				    HU.tag(TAG_I,[],tag.info)));
	    return;
	}
	if(!tag.p)  {
	    console.log("Unknown arg:" + JSON.stringify(tag));
	    return;
	}
	let label = tag.label||tag.p;
	let attr = "";
	if(Utils.isDefined(tag.ex))
	    attr=String(tag.ex);
	else if(Utils.isDefined(tag.d))
	    attr=String(tag.d);
	else
	    attr="";
	attr = attr.trim();
	if(attr.indexOf(" ")>=0) {
	    attr = '"' + attr +'"';
	} else if(attr =="") {
	    attr = '"' + attr +'"';
	}
	attr  =attr.replace(/\"/g,"&quot;");
	let value=attr;
	attr=" " +tag.p+"=" + attr +" ";
	if(block) {
	    let corpus = label +" " + (tag.tt??"") +' ' + currentLabel;
	    let call
	    if(attr.indexOf('|')>0 && attr.indexOf('(')<0) {
		call ='WikiUtil.chooseInsertText('+HU.squote(id)+','+HU.squote(tag.p)+','+
		    HU.squote(value)+','+ (tag.help?HU.squote(tag.help):'null')+ ')';
	    } else {
		call ="WikiUtil.insertText('" + id +"','"+attr+"')";
	    }
	    if(id)
		label = HU.onClick(call,label);
	    block.items.push(HU.div([
		'data-block-index',block.index,
		ATTR_DATA_CORPUS,corpus,
		ATTR_CLASS,itemClass,
		ATTR_DATA_TITLE,tag.tt??'',
		ATTR_TITLE,tag.tt??'',
		'data-attribute',attr], label));
	} else {
	    console.log("no attribute block");
	}
    };
    attrs.forEach(attr=>{
	processAttr(attr);
    });



    return blocks;
}

function getWikiEditorMenuBar(blocks,id, prefix) {
    let menu  = '';
    menu += HU.tag(TAG_LI, [],
		   HU.div([ATTR_ID,ID_SEARCH_ATTRIBUTES,
			   ATTR_CLASS,
			   HU.classes('wiki-popup-menu-header wiki-popup-menu-link',
				      CLASS_CLICKABLE),
			   ATTR_TITLE,'Search attributes'],
			  HU.getIconImage(ICON_SEARCH)));
    blocks.forEach((block,idx)=>{
	if(typeof block=='string') {
	    //	    console.log(block);
	    //TODO: this is the color tables
	    //		menu+=block;
	    return;
	}
	let title = block.title;
	//remove the display name from the title of the menu 
	if(prefix && title.toLowerCase().startsWith(prefix)) {
	    let tmp = Utils.makeLabel(title.substring(prefix.length).trim());
	    if(tmp!='') title = tmp;
	}
	if(block.items.length==0) return
	let sub;
	if(Array.isArray(block.items)) {
	    sub = Utils.wrap(block.items,HU.open(TAG_LI),'');
	} else {
	    sub = block.items;
	}
	menu += HU.tag(TAG_LI, [],
		       HU.div([ATTR_CLASS,
			       'wiki-popup-menu-header wiki-popup-menu-link '],title) +
		       HU.tag(TAG_UL,
			      [ATTR_CLASS,CLASS_WIKI_POPUP_MENU_ITEM], sub));
    });
    let menubar = HU.div([ATTR_CLASS,'wiki-popup-menubar',
			  ATTR_ID, id],
			 HU.tag(TAG_UL, [ATTR_ID, id+'_inner',
					 ATTR_CLASS, 'sf-menu'], menu))
    return menubar;
}



function Transcriber(container,args) {
    this.audioChunks = [];
    this.container = container;
    let opts = {
	appendLabel:'Append',
	addExtra:true
    }
    if(args) $.extend(opts,args);
    this.opts = opts;
}

Transcriber.prototype = {

    jq:function(id) {
	return this.container.jq(id);
    },
    domId:function(id) {
	return this.container.domId(id);
    },    
    appendText:function(val) {
	this.container.handleTranscribeText(val);
    },
    getAnchor:function() {
	return this.container.getTranscribeAnchor();
    },
    transcribeStart:function() {
	this.transcribePlaying = true;
	this.mediaRecorder.start();
	this.transcribeStartTime = new Date();
	this.jq(ID_TRANSCRIBE_PLAY).html(HU.getIconImage('fa-solid fa-stop fa-gray'));
	let updateTime = ()=>{
	    let now = new Date();
	    let diff = now.getTime()-this.transcribeStartTime.getTime();
	    
	    let seconds = parseInt((this.transcribeElapsedTime+diff)/1000);
	    this.jq(ID_TRANSCRIBE_LABEL).html(seconds +' seconds');
	    this.transcribeMonitor = setTimeout(updateTime,500);
	};
	this.transcribeMonitor = setTimeout(updateTime,500);
    },
    transcribeStop:function() {
	this.transcribePlaying = false;
	if(this.transcribeStartTime) {
	    let now = new Date();
	    let diff = now.getTime()-this.transcribeStartTime.getTime();
	    this.transcribeElapsedTime  += diff;
	}
	try {
	    this.mediaRecorder.stop();
	} catch(err){}
	if(this.transcribeMonitor) clearTimeout(this.transcribeMonitor);
	this.jq(ID_TRANSCRIBE_PLAY).html(HU.getIconImage('fa-solid fa-microphone fa-gray'));
    },
    transcribeClear:function() {
	this.audioChunks = [];
	if(this.transcribeMonitor) clearTimeout(this.transcribeMonitor);
	this.transcribeElapsedTime = 0;
	try {
	    this.mediaRecorder.stop();
	} catch(err){}
    },

    transcribeDoIt:function() {
	this.callDoIt = false;
	if(!this.audioChunks || this.audioChunks.length==0) {
	    alert('No audio has been captured');
	    return
	}
	let file = new Blob(this.audioChunks, {
	    'type': this.transcribeMime
	});
	let formData = new FormData();
	let url = RamaddaUtils.getUrl('/llm/transcribe');
	let data = new FormData();
	this.jq(ID_TRANSCRIBE_LOADING).show();
	data.append('mimetype', this.transcribeMime);
	data.append('audio-file', file);
	data.append(ARG_ENTRYID,this.opts.entryId);
	data.append(ARG_GROUP,this.opts.entryId);
	if(HU.isChecked(this.jq('transcribe_sendtochat'))) {
	    data.append('sendtochat','true');	    
	}

	if(HU.isChecked(this.jq(ID_TRANSCRIBE_ADD_FILE))) {
	    data.append('addfile','true');	    
	}
	$.ajax({
	    url: url,
	    data: data,
	    cache: false,
	    contentType: false,
	    processData: false,
	    method: 'POST',
	    type: 'POST',
	    success: (data)=>{
		this.jq(ID_TRANSCRIBE_LOADING).hide();
		this.transcribeClear();
		this.jq(ID_TRANSCRIBE_LABEL).html('0 seconds');
		let results = data.results??data.error;
		if(!Utils.stringDefined(results)) results = 'No results'
		this.jq(ID_TRANSCRIBE_TEXT).val(results);
	    },
	    error: (data) =>{
		this.jq(ID_TRANSCRIBE_LOADING).hide();
		alert('transcription failed');
		console.log(data);
	    }
	});
    },
    doTranscribe:function() {
	if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
	    alert('media recording not supported');
	    return;
	}
	navigator.mediaDevices.getUserMedia({audio: true,}).then((stream) => {
	    this.transcribeMime = ['audio/mp3','audio/mp4','audio/wav', 'audio/webm','audio/mpeg']
		.filter(MediaRecorder.isTypeSupported)[0];
	    if(!this.transcribeMime) {
		alert('No audio formats available');
		return;
	    }
	    this.mediaRecorder = new MediaRecorder(stream, {mimeType: this.transcribeMime});
	    this.mediaRecorder.addEventListener('dataavailable', event => {
		//		console.log("data event");
		this.audioChunks.push(event.data);
	    });
	    this.mediaRecorder.addEventListener("stop", () => {
		//		console.log("stop event");
		if(this.callDoIt) this.transcribeDoIt();
	    });
	    let html = '';
	    let controls =HU.hbox([
		HU.span([ATTR_TITLE,'Start recording',
			 ATTR_CLASS,CLASS_CLICKABLE,
			 ATTR_ID,this.domId(ID_TRANSCRIBE_PLAY)],
			HU.getIconImage('fa-solid fa-microphone fa-gray')),
		HU.span([ATTR_TITLE,'Transcribe recording',
			 ATTR_CLASS,CLASS_CLICKABLE,
			 ATTR_ID,this.domId(ID_TRANSCRIBE_PEN)],
			HU.getIconImage('fa-solid fa-pen fa-gray')),
		HU.boldLabel('Time')+
		    HU.div([ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_INLINE_BLOCK,
					      CSS_TEXT_ALIGN,ALIGN_RIGHT,
					      CSS_WIDTH,HU.px(150)),
			    ATTR_ID,this.domId(ID_TRANSCRIBE_LABEL)],'0 seconds'),
		HU.span([ATTR_TITLE,'Delete recording',
			 ATTR_CLASS,CLASS_CLICKABLE,
			 ATTR_ID,this.domId(ID_TRANSCRIBE_DELETE)],
			HU.getIconImage('fa-solid fa-delete-left fa-gray')),
	    ],HU.css(CSS_MARGIN_RIGHT,HU.px(5)));

	    let right =    HU.checkbox('',
				       [ATTR_ID,this.domId('transcribe_sendtochat'),
					ATTR_TITLE,'Apply LLM to transcription'],
				       false,'Apply LLM to transcription');
	    right+=SPACE2;
	    right+= HU.checkbox(this.domId(ID_TRANSCRIBE_ADD_FILE),
				[ATTR_ID,this.domId(ID_TRANSCRIBE_ADD_FILE),
				 ATTR_TITLE,'Add audio file as entry'],
				false,'Add as entry');
	    if(this.opts.addExtra)
		html+=HU.leftRightTable(controls,right);
	    else
		html=controls;

	    html+=HU.div([ATTR_STYLE,HU.css(CSS_POSITION,POSITION_RELATIVE)],
			 HU.textarea('','',[ATTR_PLACEHOLDER,'',
					    ATTR_ID,this.domId(ID_TRANSCRIBE_TEXT),
					    ATTR_ROWS,6,
					    ATTR_COLS,80,
					    ATTR_STYLE,
					    HU.css(CSS_BORDER,CSS_BASIC_BORDER,
						   CSS_PADDING,HU.px(4),
						   CSS_MARGIN,HU.px(4),
						   CSS_FONT_STYLE,FONT_ITALIC)])+
			 HU.div([ATTR_STYLE,HU.css(CSS_DISPLAY,DISPLAY_NONE,
						   CSS_POSITION,POSITION_ABSOLUTE,
						   CSS_TOP,HU.perc(50),
						   CSS_LEFT,HU.perc(50),
						   '-ms-transform', HU.translate('-50%', '-50%'),
						   CSS_TRANSFORM,HU.translate('-50%', '-50%')),
				 ATTR_ID,this.domId(ID_TRANSCRIBE_LOADING)],
				HU.image(RamaddaUtil.getCdnUrl('/icons/mapprogress.gif'),
					 [ATTR_STYLE,HU.css(CSS_WIDTH,HU.px(100))])));
	    html+=HU.buttons([HU.span([ATTR_CLASS,CLASS_DIALOG_BUTTON,'append','true'],
				      this.opts.appendLabel),
			      HU.span([ATTR_CLASS,CLASS_DIALOG_BUTTON,
				       ATTR_ID,this.domId(ID_CANCEL)],LABEL_CANCEL)]);
	    html = HU.div([ATTR_CLASS,CLASS_DIALOG],html);
	    let closeCallback =()=>{
		this.transcribeClear();
	    };
	    let dialog = this.transcribeDialog =
		HU.makeDialog({content:html,
			       anchor:this.getAnchor(),
			       my: POS_LEFT_BOTTOM,     
			       at: 'left+200 top-50',
			       title:'Transcribe',
			       callback:closeCallback,
			       header:true,
			       sticky:true,
			       draggable:true,
			       modal:false});	
	    this.transcribeElapsedTime = 0;
	    this.jq(ID_TRANSCRIBE_PEN).button().click(()=>{
		if(this.transcribePlaying) {
		    this.callDoIt = true;
		    this.transcribeStop();
		} else {
		    this.transcribeDoIt();
		}
	    });
	    this.jq(ID_TRANSCRIBE_PLAY).button().click(()=>{
		if(this.transcribePlaying) {
		    this.transcribeStop();
		} else {
		    this.transcribeStart();

		}
	    });
	    this.jq(ID_TRANSCRIBE_DELETE).click(()=>{
		this.jq(ID_TRANSCRIBE_TEXT).val('');
		this.transcribeStop();	
		this.transcribeClear();
		this.jq(ID_TRANSCRIBE_LABEL).html('0 seconds');
	    });


	    let _this = this;
	    dialog.find(HU.dotClass(CLASS_DIALOG_BUTTON)).button().click(function() {
		let val = _this.jq(ID_TRANSCRIBE_TEXT).val()??'';
		if ($(this).attr('append')) {
		    _this.appendText(val);
		} else {
		    dialog.remove();
		    closeCallback();
		}
	    });
	}).catch((err) => {
	    alert(`Error initializing transcription: ${err}`);
	});
    }

}

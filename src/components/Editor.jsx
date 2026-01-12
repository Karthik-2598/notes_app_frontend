import React, { useEffect, useState, useRef } from 'react';
import ReactQuill, {Quill} from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';
import QuillCursors from 'quill-cursors';
import { Typography, Chip, Box, Button, Dialog, List, ListItem, ListItemText, TextField, Divider} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import HistoryIcon from '@mui/icons-material/History';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveNote, setHistory, updateActiveNoteContent, updateNoteInList } from '../store/store';
import SockJS from 'sockjs-client/dist/sockjs';
import Stomp from 'stompjs';
import axios from 'axios'

if (!Quill.imports['modules/cursors']) {
  Quill.register('modules/cursors', QuillCursors);
}

//generate random user ID for session
const SESSION_USER_ID = 'user-'+Math.floor(Math.random()*1000);
const CURSOR_COLOR = '#' + Math.floor(Math.random() * 0xFFFFFF).toString(16).padStart(6, '0');

const Editor = () => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081';
    const {id} = useParams();
    const dispatch = useDispatch();
    const note = useSelector((state)=> state.notes.activeNote);
    const history = useSelector((state)=> state.notes.history);
    const [openHistory, setOpenHistory]= useState(false);
    const [title, setTitle] = useState('');

    //ref to track if the update came from server
    const isRemoteUpdate = useRef(false);
    const clientRef = useRef(null);
    const quillRef = useRef(null);
    const cursorModule = useRef(null);

    const noteContentRef = useRef('');
    //sync ref with redux state
    useEffect(()=>{
        if(note) noteContentRef.current = note.content;
    },[note]);
    useEffect(()=>{
        if(!id) return;
        let isMounted = true;

        axios.get(`${API_URL}/api/notes/${id}`).then(res=>{
            if(isMounted){
            dispatch(setActiveNote(res.data));
            setTitle(res.data.title);
            console.log("Initial Load complete");
            }
        });

        //Setup Websocket
        const socket = new SockJS(`${API_URL}/ws-notes`);
        const client = Stomp.over(socket);
        client.debug = (str)=> console.log("WS_DEBUG:", str);
        clientRef.current = client;


        client.connect({}, ()=>{
            if(!isMounted || !client.connected) return;
            console.log("CONNECTED  - NOW SUBSCRIBING");
            //text updates
            client.subscribe(`/topic/notes/${id}`,(message)=>{
                if(!isMounted) return;
                const updatedNote = JSON.parse(message.body);
                console.log("Received text:", updatedNote.content.substring(0,20) + "...");

                if(noteContentRef.current!==updatedNote.content){
                    console.log("Applying Remote Update");
                    isRemoteUpdate.current = true;
                    dispatch(setActiveNote(updatedNote));
                    setTitle(updatedNote.title);
                    setTimeout(()=>{isRemoteUpdate.current = false;}, 100);
                }else{
                    console.log("Ignoring echo..(content match)");
                }
                });

                client.subscribe(`/topic/notes/${id}/cursor`, (message)=>{
                    if(!isMounted) return;
                    const data = JSON.parse(message.body);
                    //Ignore my own messages
                    if(data.userId === SESSION_USER_ID) return;

                    console.log("Cursor received from:", data.userName);
                    //access the cursor module
                    if(cursorModule.current){
                        cursorModule.current.createCursor(data.userId, data.userName, data.color);
                        //move to new position
                        cursorModule.current.moveCursor(data.userId,{
                            index: data.index,
                            length: data.length
                        });
                    }
                });
            },(err)=>{
                console.error("WEB SOCKET ERROR:", err);
            });
            return ()=> {
                isMounted = false;
                if (client && client.connected) client.disconnect();
            };
        }, [id, dispatch]);

        //editor ready
        const handleEditorChange = (content,delta,source,editor)=>{
            if(source == 'user'){
                dispatch(updateActiveNoteContent(content));
                if(clientRef.current && clientRef.current.connected){
                    const payload = {
                        id:note.id,
                        content:content,
                        title:title
                    };
                    clientRef.current.send(`/app/notes/${id}/edit`, {}, JSON.stringify(payload));
                }
            }
        };

        const handleSelectionChange = (range,source,editor)=>{
            if(source == 'user' && range && clientRef.current){
                const cursorPayload = {
                    userId: SESSION_USER_ID,
                    userName: "User" + SESSION_USER_ID.split('-')[1],
                    index : range.index,
                    length: range.length,
                    color: CURSOR_COLOR
                };
                clientRef.current.send(`/app/notes/${id}/cursor`, {}, JSON.stringify(cursorPayload));
            }
        }
        const attachQuillRefs = (el) =>{
            if(el){
                quillRef.current = el;
                const quill = el.getEditor();
                setTimeout(() => {
              // Check if cursors module is already loaded
              if (!quill.getModule('cursors')) {
                  console.log("Registering Cursors v4...");
                  // Native Quill 2.0 Registration
                  Quill.register('modules/cursors', QuillCursors);
              }
            const cursors = quill.getModule('cursors');
            if(cursors){
                cursorModule.current = cursors;
                console.log(">>>CURSORS MODULE READY");
            }else{
                console.warn(">>CURSORS MODULE FAILED");
            }
            },100);
        };
    };
    //     //text change
    //    const handleContentChange = (content)=>{
    //     if(isRemoteUpdate.current || !note) return;
    //     dispatch(updateActiveNoteContent(content));

    //     sendWebSocketUpdate({...note, content: content, title: title});
    //    };

       //handle title change
       const handleTitleChange = (e)=>{
        const newTitle = e.target.value;
        setTitle(newTitle);
        if(clientRef.current && clientRef.current.connected){
            const payload={
                    id: note.id,
                    title: newTitle,
                    content: note.content
            };
            clientRef.current.send(`/app/notes/${id}/edit`, {}, JSON.stringify(payload))
        }
       };

     const handleSave = async()=>{
       try{
        const res = await axios.put(`${API_URL}/api/notes/${id}`,{
            title: title,
            content: note.content
        });
        dispatch(updateNoteInList(res.data));
        alert("Note saved successfully");
     }catch(error){
        console.error(error);
    }
}

     //History logic
        const handleViewHistory = async()=>{
            try{
                const res = await axios.get(`${API_URL}/api/notes/${id}/history`);
                dispatch(setHistory(res.data));
                setOpenHistory(true);
            }catch(e){
                console.error(e);
            }
        };

        const restoreVersion = (versionContent) =>{
            dispatch(updateActiveNoteContent(versionContent));
            setOpenHistory(false);
            if(clientRef.current){
                clientRef.current.send(`/app/notes/${id}/edit`, {}, JSON.stringify({...note,content:versionContent, title}));
            }
        };
        if(!note)
            return <Typography sx={{p:4}}>LOADING THE NOTE....</Typography>;

  return (
    <Box sx={{ 
            flexGrow: 1, 
            height: '100vh', 
            overflow: 'hidden',
            display: 'flex', 
            flexDirection: 'column',
            bgcolor: 'background.default',
            color: 'text.primary'
        }}>
            <Box sx={{ p: 4, pb: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Box sx={{display:'flex',justifyContent: 'flex-end', alignItems:'center', gap:1}}>
        <Chip 
                        label={`v${note.currentVersion}`} 
                        color="default" 
                        variant="outlined" 
                        size="small" 
                        sx={{ borderColor: 'rgba(255,255,255,0.2)', color: 'text.secondary' }}
                    />
                    <Button 
                        variant="outlined" 
                        color="inherit" 
                        size="small" 
                        startIcon={<HistoryIcon />} 
                        onClick={handleViewHistory}
                        sx={{ borderColor: 'rgba(255,255,255,0.2)', color: 'text.secondary' }}
                    >
                        History
                    </Button>
                    <Button 
                        variant="contained" 
                        color="primary" 
                        size="small" 
                        startIcon={<SaveIcon />} 
                        onClick={handleSave}
                    >
                        Save
                    </Button>
                </Box>
        <TextField 
            variant="standard" 
            value={title} 
            onChange={handleTitleChange}
            placeholder="Note Title"
           InputProps={{ 
                        disableUnderline: true,
                        sx: { fontSize: '2.5rem', fontWeight: 800, color: 'text.primary' } 
                    }}
                    fullWidth
                    multiline
        />
        </Box>
             
   <Box sx={{ flexGrow: 1, overflowY: 'auto', px: 4, pb: 4 }}>
    <ReactQuill 
        ref= {attachQuillRefs}
        theme="snow" 
        value={note.content || ''} 
        onChange={handleEditorChange} 
        onChangeSelection={handleSelectionChange} //Listen for cursor moves
        modules={{
            cursors:true,
            toolbar: [
                [{ 'header': [1, 2, false] }],
                ['bold', 'italic', 'underline', 'strike'],
                [{'list': 'ordered'}, {'list': 'bullet'}],
                ['link', 'code-block','clean']
            ],
        }}
      />
      </Box>
    <Dialog open={openHistory} onClose={()=> setOpenHistory(false)} maxWidth="sm" fullWidth>
        <Box sx={{p:2, bgcolor: '#1e1e1e', color: 'white'}}>
            <Typography variant="h6" sx={{mb:2}}>Version History</Typography>
            <List>
                {history.length>0 ? history.map((h)=>(
                   <ListItem button key={h.id} onClick={()=> restoreVersion(h.content)} sx={{borderBottom: '1px solid #333'}}>
                    <ListItemText 
                    primary={`Version ${h.version} - ${new Date(h.savedAt).toLocaleString()}`}
                    secondaryTypographyProps={{style:{color:'#aaa'}}}
                     />
                   </ListItem> 
                )): <Typography sx={{p:2}}>No history versions found yet..</Typography>}
            </List>
        </Box>
    </Dialog>
    </Box>
  );
};


export default Editor;

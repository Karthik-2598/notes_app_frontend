import React, { useEffect, useRef } from 'react';
import { Drawer, List, ListItem, ListItemText, ListItemButton, Divider, Toolbar, Typography, Fab, IconButton ,Box,TextField,Avatar } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import EditNoteIcon from '@mui/icons-material/EditNote'; // New "Create" icon
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
// import AddIcon from '@mui/icons-material/Add';
// import DeleteIcon from '@mui/icons-material/Delete';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { setNotesList, store } from '../store/store';
import axios from 'axios';

import SockJS from 'sockjs-client/dist/sockjs';import Stomp from 'stompjs';

const drawerWidth = 280;
const Sidebar = () => {
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081';
    const socketRef = useRef(null);
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const notes = useSelector((state)=> state.notes.notesList);

    const handleRealTimeAdd = (newNote)=>{
        const currentList = store.getState().notes.notesList;
        if(!currentList.find(n=> n.id === newNote.id)){
            dispatch(setNotesList([newNote, ...currentList]));
        }
    };

    const handleRealTimeDelete = (deleteId)=>{
        const currentList = store.getState().notes.notesList;
        dispatch(setNotesList(currentList.filter(n=>n.id !== deleteId)));
    };
    const handleRealTimeUpdate = (updatedNote) =>{
        const currentList = store.getState().notes.notesList;
        const newList = currentList.map(n=>n.id===updatedNote.id?{...n, ...updatedNote}: n);
        dispatch(setNotesList(newList));
    };
    const refreshNotes = ()=>{
        axios.get(`${API_URL}/api/notes`)
        .then(res=> dispatch(setNotesList(res.data)))
        .catch(err=> console.error("Error fetching notes:", err));
    }
     useEffect(()=>{
     refreshNotes();
     //setup websocket real-time updates
     const socket = new SockJS(`${API_URL}/ws-notes`);
     const client = Stomp.over(socket);
     client.debug = null;
     socketRef.current = client;
     client.connect({},()=>{
        client.subscribe('/topic/notes', (message)=>{
            const newNote = JSON.parse(message.body);
            handleRealTimeAdd(newNote);
        });
        client.subscribe('/topic/notes/delete', (message)=>{
            const deleteId = JSON.parse(message.body);
            handleRealTimeDelete(deleteId);
        });
        client.subscribe('/topic/notes/update', (message)=>{
            const updateNote = JSON.parse(message.body);
            handleRealTimeUpdate(updateNote);
        })
     });
     return ()=>{
        if(client && client.connected) client.disconnect();
     };
     },[]); //refresh the notes on the startup
   

    const createNote = async()=>{
        try{
            const res = await axios.post(`${API_URL}/api/notes`, {
                title:"New Note",
                content: ""
            });
            navigate(`/note/${res.data.id}`);
        }catch(error){
            console.error("Error creating note", error);
        }
    }

    const deleteNote = async(e, id)=>{
        e.stopPropagation();
        if(!window.confirm("Are you sure you want to delete this note?"))
            return;
        try{
            await axios.delete(`${API_URL}/api/notes/${id}`);
            navigate('/');
        }catch(error){
            console.error("Error deleting note", error);
        }
    };
  return (
    <Drawer variant = "permanent"
    sx={{width: drawerWidth , flexShrink:0, [`&.MuiDrawer-paper`]: {width: drawerWidth, boxSizing: 'border-box',borderRight: '1px solid rgba(255,255,255,0.1)'}}}>

        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32, fontSize: '0.9rem' }}>U</Avatar>
                <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                    My Workspace
                </Typography>
            </Box>

            <Box sx={{ px: 2, pb: 2 }}>
                <ListItemButton 
                    onClick={createNote}
                    sx={{ 
                        bgcolor: 'primary.main', 
                        color: 'white', 
                        borderRadius: '8px', 
                        justifyContent: 'center',
                        '&:hover': { bgcolor: 'primary.dark' }
                    }}
                >
                    <EditNoteIcon sx={{ mr: 1 }} />
                    <Typography fontWeight="bold">New Note</Typography>
                </ListItemButton>
            </Box>


            <Box sx={{ px: 2, mb: 1 }}>
                <TextField 
                    placeholder="Search notes..." 
                    size="small" 
                    fullWidth 
                    variant="outlined"
                    InputProps={{
                        startAdornment: <SearchIcon sx={{ color: 'text.secondary', mr: 1, fontSize: 20 }} />,
                        sx: { borderRadius: '8px', bgcolor: 'rgba(255,255,255,0.05)', fontSize: '0.9rem' }
                    }}
                />
            </Box>
        <Divider sx={{ my: 1, borderColor: 'rgba(255,255,255,0.1)' }}/>
        <List sx={{px:1}}>
            {notes.map((note)=>(
                <ListItem key={note.id} disablePadding
                secondaryAction={
                <IconButton edge="end" aria-label="delete" onClick={(e) => deleteNote(e, note.id)} size="small">
<DeleteOutlineIcon sx={{ color: 'text.secondary', '&:hover': { color: 'error.main' } }} />                </IconButton>
            }
                >
                    <ListItemButton
                    selected={window.location.pathname.includes(note.id.toString())} 
                    onClick={()=> navigate(`note/${note.id}`)}>
                        <ListItemText 
                        primary={note.title || 'Untitiled'}
                       primaryTypographyProps={{ fontWeight: 500, noWrap: true, fontSize: '0.95rem' }}
                        secondary={new Date(note.lastModified).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour:'2-digit', minute:'2-digit' })}
                        secondaryTypographyProps={{ fontSize: '0.75rem', color: 'text.secondary' }}/>
                    </ListItemButton>
                </ListItem>
            ))}
        </List>
    </Drawer>
  );
};

export default Sidebar;
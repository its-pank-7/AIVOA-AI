import { configureStore, createSlice } from '@reduxjs/toolkit';
const initialState={source:'',method:'5 Whys',analysis:null,loading:false,error:'',saved:[],
  // added for the redesign (existing fields above are unchanged)
  records:[],recordsLoading:true,view:'dashboard',openId:null};
const slice=createSlice({name:'rca',initialState,reducers:{setSource:(s,a)=>{s.source=a.payload},setMethod:(s,a)=>{s.method=a.payload},setAnalysis:(s,a)=>{s.analysis=a.payload},setLoading:(s,a)=>{s.loading=a.payload},setError:(s,a)=>{s.error=a.payload},setSaved:(s,a)=>{s.saved=a.payload},clearAnalysis:s=>{s.analysis=null},
  setRecords:(s,a)=>{s.records=a.payload;s.recordsLoading=false},setView:(s,a)=>{s.view=a.payload},setOpenId:(s,a)=>{s.openId=a.payload}}});
export const {setSource,setMethod,setAnalysis,setLoading,setError,setSaved,clearAnalysis,setRecords,setView,setOpenId}=slice.actions;
export default configureStore({reducer:{rca:slice.reducer}});

import openpyxl, pandas as pd, json, pathlib
p=pathlib.Path(__file__).parent
w=openpyxl.load_workbook(p/'Attendee Dataset.xlsx',data_only=True)
ids={'Campaigns':'campaign_id','Daily Marketing':'activity_id','People':'person_id','Interest and Engagement':'interaction_id','Registrations':'registration_id','Registration History':'history_id','Check-ins':'event_id'}
d={}; audit={}
for s in w:
 r=list(s.values); f=pd.DataFrame(r[1:],columns=r[0]); key=ids.get(s.title); a={'rows':len(f),'missing':{k:int(v) for k,v in f.isna().sum().items() if v},'duplicate_ids':int(f.duplicated(key).sum()) if key else 0,'conflicting_ids':int(f.drop_duplicates().duplicated(key).sum()) if key else 0,'dates':{c:[str(f[c].min()),str(f[c].max())] for c in f if pd.api.types.is_datetime64_any_dtype(f[c])}}; audit[s.title]=a; d[s.title]=f.drop_duplicates(key) if key else f
people=d['People']; ext=set(people.loc[people.person_type=='external','person_id']); reg=d['Registrations']; reg=reg[reg.person_id.isin(ext)]; chk=d['Check-ins']; att=chk[(chk.person_id.isin(ext))&(chk.result=='admitted')&(chk.verification=='verified')]; m=d['Daily Marketing']; metrics=['impressions','clicks','reported_reach','landing_page_sessions','registration_starts','marketing_spend_inr']; channels=[]
for _,c in d['Campaigns'].iterrows():
 k=c.campaign_id; r=set(reg.loc[reg.campaign_id==k,'person_id']); a=set(att.loc[att.campaign_id==k,'person_id']); channels.append({'id':k,'name':c.campaign_name,'registrations':len(r),'attendees':len(a),'identified':int(((people.first_campaign_id==k)&(people.person_type=='external')).sum()),**{j:int(m.loc[m.campaign_id==k,j].sum()) for j in metrics}})
monthly=[]
for period in ['2025-01','2025-02','2025-03','2025-04']:
 mm=m[m.activity_date.dt.strftime('%Y-%m')==period]; rr=reg[reg.registered_at.dt.strftime('%Y-%m')==period]; aa=att[att.occurred_at.dt.strftime('%Y-%m')==period]; monthly.append({'month':period,'registrations':rr.person_id.nunique(),'attendees':aa.person_id.nunique(),**{j:int(mm[j].sum()) for j in metrics}})
h=d['Registration History'].sort_values('effective_at').drop_duplicates('registration_id',keep='last'); h=h[h.person_id.isin(ext)]
base={'identified':len(ext),'registrations':reg.person_id.nunique(),'attendees':att.person_id.nunique(),'attendee_reg_overlap':len(set(att.person_id)&set(reg.person_id)),'unattributed':len(set(att.person_id)-set(att.loc[att.campaign_id.notna(),'person_id'])),'budget':300000,**{j:int(m[j].sum()) for j in metrics}}
result={'baseline':base,'channels':channels,'monthly':monthly,'audit':audit,'latest_status':h.status.value_counts().to_dict(),'registration_multi_channel':int(reg.groupby('person_id').campaign_id.nunique().gt(1).sum()),'checkin_multi_channel':int(att.groupby('person_id').campaign_id.nunique().gt(1).sum()),'interaction_types':d['Interest and Engagement'].event_type.value_counts().to_dict()}
(p/'data.json').write_text(json.dumps(result,indent=2,default=int)); print(json.dumps({k:v for k,v in result.items() if k!='audit'},indent=2,default=int)); print(json.dumps(audit,indent=2))

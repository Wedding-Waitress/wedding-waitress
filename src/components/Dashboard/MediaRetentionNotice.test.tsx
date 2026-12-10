import React from 'react';
import {render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {expect,it,vi} from 'vitest';
import {MediaRetentionNotice} from './MediaRetentionNotice';
vi.mock('@/hooks/usePaidAccessState',()=>({usePaidAccessState:()=>({state:{paid_plan:true,expires_at:'2099-01-01T00:00:00Z'}})}));
vi.mock('@/hooks/useUserPlan',()=>({useUserPlan:()=>({hasPlatformOwnerAccess:false})}));
it('takes active customers to the existing protected gallery downloads',()=>{
 render(<MemoryRouter><MediaRetentionNotice always dashboardCards classicHeading/></MemoryRouter>);
 expect(screen.getByRole('heading',{name:'Keep your event memories'})).toBeInTheDocument();
 expect(screen.getByRole('link',{name:'Download your media'})).toHaveAttribute('href','/dashboard/photo-video-gallery/photo-video-sharing');
});

import React from 'react';import {render,screen} from '@testing-library/react';import {DndContext} from '@dnd-kit/core';import {it,expect,vi} from 'vitest';import {TableCard} from './TableCard';
it('gives every Head Table guest including both partners the ordinary numbered row and drag handle',()=>{const guests=[{id:'one',first_name:'Alex',last_name:'Smith',table_id:'head',seat_no:2},{id:'two',first_name:'Casey',last_name:'Jones',table_id:'head',seat_no:1},{id:'child',first_name:'Robin',last_name:'Jones',table_id:'head',seat_no:3}];const table={id:'head',name:'Bridal Table',table_purpose:'head',limit_seats:6,head_seating_order:guests.map(g=>({kind:'guest',guest_id:g.id})),guest_count:3};render(<DndContext><TableCard table={table as any} guests={guests as any} eventId="event" onEdit={vi.fn()} onDelete={vi.fn()} /></DndContext>);expect(screen.getAllByTitle('Drag guest to another seat or table')).toHaveLength(3);expect(screen.getAllByRole('listitem').map(row=>row.textContent)).toEqual(['Casey Jones (Seat 1)','Alex Smith (Seat 2)','Robin Jones (Seat 3)']);expect(screen.queryByRole('button',{name:'Arrange Head Table Seating'})).toBeNull();});

it('updates head occupancy from the same guest snapshot while table metadata is still stale',()=>{
 const guests=[{id:'new',event_id:'event',user_id:'owner',first_name:'New',table_id:'head',seat_no:2}];
 const table={id:'head',event_id:'event',user_id:'owner',name:'VIP',table_purpose:'head',limit_seats:4,head_seating_order:[{kind:'participant',participant:'primary_1',seat_no:1}],guest_count:0};
 render(<DndContext><TableCard table={table as any} guests={guests as any} participant1="Host" eventId="event" onEdit={vi.fn()} onDelete={vi.fn()}/></DndContext>);
 expect(screen.getByText('2 occupied · 2 available')).toBeInTheDocument();
});

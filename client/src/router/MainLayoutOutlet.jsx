import React from 'react';
import { Outlet } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';

const MainLayoutOutlet = () => {
    return (
        <MainLayout>
            <Outlet />
        </MainLayout>
    );
};

export default MainLayoutOutlet;

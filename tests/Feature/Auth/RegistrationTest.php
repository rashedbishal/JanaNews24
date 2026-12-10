<?php

test('staff registration endpoints are unavailable', function () {
    $this->get('/register')->assertNotFound();
    $this->post('/register')->assertNotFound();
    $this->get('/admin/register')->assertNotFound();
    $this->post('/admin/register')->assertNotFound();
});

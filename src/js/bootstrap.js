'use strict';
const isDemoFrame=document.documentElement.hasAttribute('data-ets-demo');
const demoSource=isDemoFrame?'':'<!doctype html>'+document.documentElement.outerHTML.replace('<html ','<html data-ets-demo ');
const $=id=>document.getElementById(id), NS='http://www.w3.org/2000/svg', ELEMENTS=['H','ʔ','A','I','U','L'],KEY='element-tree-studio-v1';
const clone=x=>JSON.parse(JSON.stringify(x));
